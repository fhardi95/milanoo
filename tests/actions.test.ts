import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const session = vi.hoisted(() => ({ admin: true }));
vi.mock('next/cache', () => ({ revalidatePath: () => {}, updateTag: () => {}, unstable_cache: (fn: unknown) => fn }));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': '10.0.0.1' }) }));
vi.mock('@/lib/session', () => ({ getUser: async () => null, requireAdmin: async () => { if (!session.admin) throw new Error('NOT_ADMIN'); return { id: 'a' }; } }));

const { saveProduct, deleteProduct, refundOrder, saveSettings, saveDiscount, uploadImage } = await import('@/actions/admin');
const { quoteBag, checkout } = await import('@/actions/shop');
const { db } = await import('@/lib/db');

let categoryId: string;
const form = (o: Record<string, string>) => { const f = new FormData(); Object.entries(o).forEach(([k, v]) => f.set(k, v)); return f; };
const fields = (o: Record<string, string> = {}) => form({
  name: 'Green Coat', slug: '', shortDescription: 'Short', description: 'Long', categoryId, status: 'ACTIVE', price: '95.50', salePrice: '', costPrice: '40', supplyConfirmed: 'on',
  adminNotes: '', shippingInfo: '', specifications: 'Material: Wool: blend\nbad line', seoTitle: '', seoDescription: '',
  images: JSON.stringify([{ url: 'https://www-s.mlo.me/a.jpg', alt: 'Coat' }]), variants: JSON.stringify([{ sku: 'GC-M', size: 'M', colour: 'Green', quantity: 5, was: 0, lowStockThreshold: 2 }]), ...o,
});
const only = () => db.product.findFirstOrThrow({ include: { variants: { include: { inventory: true } }, images: true } });

beforeEach(async () => {
  session.admin = true;
  await db.$executeRawUnsafe('TRUNCATE "Order", "Product", "Category", "Discount", "ShippingSettings", "Redirect", "RateLimit", "StoreSettings" CASCADE');
  categoryId = (await db.category.create({ data: { name: 'Coats', slug: 'coats' } })).id;
});

describe('admin actions', () => {
  it('all refuse anyone who is not an admin', async () => {
    session.admin = false;
    for (const run of [saveProduct, deleteProduct, refundOrder, saveSettings, saveDiscount]) await expect(run(null, fields())).rejects.toThrow('NOT_ADMIN');
    await expect(uploadImage(new FormData())).rejects.toThrow('NOT_ADMIN');
    expect(await db.product.count()).toBe(0);
  });
  it('creates a product with images, stock and specifications', async () => {
    expect(await saveProduct(null, fields())).toMatchObject({ ok: true });
    expect(await only()).toMatchObject({ slug: 'green-coat', price: 9550, costPrice: 4000, status: 'ACTIVE', specifications: [{ name: 'Material', value: 'Wool: blend' }], images: [{ alt: 'Coat' }], variants: [{ inventory: { quantity: 5 } }] });
  });
  it.each([
    ['unconfirmed supply', { supplyConfirmed: '' }], ['no images', { images: '[]' }], ['sale above price', { salePrice: '99' }], ['bad price', { price: '-5' }],
    ['image from another site', { images: JSON.stringify([{ url: 'https://evil.com/a.jpg', alt: 'x' }]) }],
  ])('refuses %s', async (_n, o) => {
    expect(await saveProduct(null, fields(o))).toMatchObject({ ok: false });
    expect(await db.product.count()).toBe(0);
  });
  it('keeps sales made while editing, and redirects a renamed address', async () => {
    await saveProduct(null, fields());
    const p = await only(), v = p.variants[0];
    await db.inventory.update({ where: { variantId: v.id }, data: { quantity: { decrement: 2 } } }); // Sold meanwhile.
    const r = await saveProduct(null, fields({ id: p.id, slug: 'emerald-coat', variants: JSON.stringify([{ id: v.id, sku: 'GC-M', size: 'M', colour: 'Green', quantity: 8, was: 5, lowStockThreshold: 2 }]) }));
    expect(r).toMatchObject({ ok: true });
    expect((await only()).variants[0].inventory!.quantity).toBe(6);
    expect(await db.redirect.findFirst()).toMatchObject({ from: '/products/green-coat', to: '/products/emerald-coat' });
  });
  it('explains the 50-product limit', async () => {
    await db.product.createMany({ data: Array.from({ length: 50 }, () => ({ name: 'x', slug: randomUUID(), shortDescription: 's', description: 'd', price: 1, status: 'ACTIVE' as const, supplyConfirmed: true, categoryId })) });
    expect((await saveProduct(null, fields()))!.message).toContain('50 active products');
  });
  it('will not mark policies reviewed without business details', async () => {
    expect(await saveSettings(null, form({ announcement: '', legalName: '', companyNumber: '', vatNumber: '', address: '', supportEmail: '', supportPhone: '', returnDays: '14', returnPostage: '', legalReviewed: 'on' }))).toMatchObject({ ok: false });
  });
});

describe('bag and checkout', () => {
  it('prices from the database, applies codes and flags what is gone', async () => {
    await saveProduct(null, fields({ salePrice: '80' }));
    await saveDiscount(null, form({ code: 'five', type: 'FIXED', value: '5', minSubtotal: '', maxUses: '', startsAt: '', endsAt: '' }));
    const ship = await db.shippingSettings.create({ data: { name: 'Std', price: 495, minDays: 1, maxDays: 2, active: true } });
    const id = (await only()).variants[0].id;
    const q = await quoteBag([{ variantId: id, quantity: 2, unitPrice: 1 }, { variantId: 'gone', quantity: 1 }], ship.id, 'FIVE');
    expect(q).toMatchObject({ subtotal: 16000, discountTotal: 500, shippingTotal: 495, total: 15995, missing: ['gone'], discountOk: true });
    expect(JSON.stringify(q)).not.toContain('costPrice');
  });
  it('rejects tampered checkouts before touching the database', async () => {
    const base = { key: randomUUID(), email: 'a@b.co', lines: [{ variantId: 'x', quantity: 1 }], shippingId: 's', discountCode: '', terms: true };
    for (const bad of [{ quantity: -1 }, { quantity: 0.5 }, { quantity: 9999 }]) expect(await checkout({ ...base, lines: [{ variantId: 'x', ...bad }] })).toHaveProperty('error');
    expect(await checkout({ ...base, terms: false })).toEqual({ error: 'Please accept the terms of sale' });
    expect(await checkout(base)).toEqual({ error: 'An item in your bag is no longer available. Please review your bag.' });
    expect(await db.order.count()).toBe(0);
  });
});
