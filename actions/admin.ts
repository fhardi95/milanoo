'use server';

import { put } from '@vercel/blob';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma/client';
import { fail, issue, ok, type ActionState } from '@/lib/action';
import { db } from '@/lib/db';
import { sendShipped } from '@/lib/email';
import { parseMoney } from '@/lib/money';
import { releaseOrder, settlePending, syncRefund } from '@/lib/orders';
import { requireAdmin } from '@/lib/session';
import { MAX_ACTIVE_PRODUCTS, slugify } from '@/lib/site';
import { getStripe } from '@/lib/stripe';

type Result = Promise<ActionState & { url?: string } | null>;

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, 'Required');
const money = z.string().transform((s, ctx) => { const n = parseMoney(s); if (n === null) { ctx.addIssue({ code: 'custom', message: 'Enter an amount such as 24.50' }); return z.NEVER; } return n; });
const optionalMoney = z.union([z.literal('').transform(() => null), money]);
const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
const flag = z.literal('on').optional().transform(Boolean);
const slug = z.string().trim().max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens');
const imageUrl = z.url().refine((u) => { const { protocol, hostname } = new URL(u); return protocol === 'https:' && (hostname === 'www-s.mlo.me' || hostname.endsWith('.public.blob.vercel-storage.com')); }, 'Images must be uploaded here, or come from www-s.mlo.me');
const date = z.union([z.literal('').transform(() => null), z.coerce.date()]);

function explain(e: unknown): ActionState {
  if (e instanceof z.ZodError) return fail(issue(e));
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === 'P2002') return fail('That name, address, code or SKU is already in use. It must be unique.');
    if (e.code === 'P2003') return fail('This is still in use elsewhere, so it can’t be deleted.');
    if (e.code === 'P2025') return fail('This item no longer exists. Refresh the page.');
  }
  const message = e instanceof Error ? e.message : String(e);
  if (message.includes('ACTIVE_PRODUCT_LIMIT')) return fail(`You already have ${MAX_ACTIVE_PRODUCTS} active products. Archive one first.`);
  if (message.includes('Inventory_quantity_nonnegative')) return fail('Stock can’t go below zero. An order may have just come in: refresh and check.');
  console.error('[admin]', message);
  return fail('That could not be saved. Please try again.');
}

const productSchema = z.object({
  name: required(120), slug, shortDescription: required(300), description: required(10_000), categoryId: required(40),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']), price: money, salePrice: optionalMoney, costPrice: optionalMoney,
  supplyConfirmed: flag, featured: flag, adminNotes: text(5000), shippingInfo: text(1000), specifications: text(5000), seoTitle: text(70), seoDescription: text(170),
  images: z.string().transform((s) => JSON.parse(s)).pipe(z.array(z.object({ url: imageUrl, alt: required(200) })).max(10)),
  variants: z.string().transform((s) => JSON.parse(s)).pipe(z.array(z.object({ id: z.string().max(40).optional(), sku: required(60), size: text(40), colour: text(40), quantity: int(0, 100_000), was: int(0, 100_000), lowStockThreshold: int(0, 1000) })).min(1, 'Add at least one').max(60)),
});

export async function saveProduct(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id') ?? '');
  let created: string | null = null;
  try {
    const raw = Object.fromEntries(form);
    const { images, variants, specifications, ...d } = productSchema.parse({ ...raw, slug: String(raw.slug || '') || slugify(String(raw.name ?? '')) });
    if (d.salePrice !== null && d.salePrice >= d.price) return fail('The sale price must be lower than the price.');
    if (d.status === 'ACTIVE') {
      if (!d.supplyConfirmed) return fail('Tick “supply, images and facts confirmed” before making this active.');
      if (images.length === 0) return fail('Add at least one image before making this active.');
    }
    const specs = specifications.split('\n').map((l) => l.split(/:(.*)/s).map((x) => x.trim())).filter((p) => p[0] && p[1]).map(([name, value]) => ({ name, value }));
    const related = form.getAll('related').map(String).filter((r) => r !== id).map((r) => ({ id: r }));

    const saved = await db.$transaction(async (tx) => {
      const before = id ? await tx.product.findUniqueOrThrow({ where: { id }, select: { publishedAt: true, slug: true } }) : null;
      const data = { ...d, seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null, specifications: specs, publishedAt: before?.publishedAt ?? (d.status === 'ACTIVE' ? new Date() : null) };
      const p = id
        ? await tx.product.update({ where: { id }, data: { ...data, related: { set: related } } })
        : await tx.product.create({ data: { ...data, related: { connect: related } } });
      if (before && before.slug !== p.slug) {
        // Keep old links and search rankings working after a rename.
        await tx.redirect.deleteMany({ where: { from: `/products/${p.slug}` } });
        await tx.redirect.updateMany({ where: { to: `/products/${before.slug}` }, data: { to: `/products/${p.slug}` } });
        await tx.redirect.upsert({ where: { from: `/products/${before.slug}` }, create: { from: `/products/${before.slug}`, to: `/products/${p.slug}` }, update: { to: `/products/${p.slug}` } });
      }
      await tx.productImage.deleteMany({ where: { productId: p.id } });
      await tx.productImage.createMany({ data: images.map((i, position) => ({ ...i, position, productId: p.id })) });
      await tx.productVariant.deleteMany({ where: { productId: p.id, id: { notIn: variants.flatMap((v) => v.id ?? []) } } });
      for (const [position, { id: variantId, quantity, was, lowStockThreshold, ...v }] of variants.entries()) {
        if (variantId) {
          await tx.productVariant.update({ where: { id: variantId, productId: p.id }, data: { ...v, position } });
          // Apply the change, not the total, so sales made while editing aren't undone.
          await tx.inventory.update({ where: { variantId }, data: { quantity: { increment: quantity - was }, lowStockThreshold } });
        } else {
          await tx.productVariant.create({ data: { ...v, position, productId: p.id, inventory: { create: { quantity, lowStockThreshold } } } });
        }
      }
      return p;
    });
    if (!id) created = saved.id;
  } catch (e) { return explain(e); }
  updateTag('catalog'); updateTag('settings');
  revalidatePath('/admin/products');
  if (created) return { ok: true, message: 'Product created.', url: `/admin/products/${created}` };
  revalidatePath(`/admin/products/${id}`);
  // The form remounts with fresh stock figures after saving, so the page itself shows the message.
  return { ok: true, message: 'Saved.', url: `/admin/products/${id}?saved=1` };
}

export async function deleteProduct(_: ActionState, form: FormData): Result {
  await requireAdmin();
  try { await db.product.delete({ where: { id: String(form.get('id')) } }); } catch (e) { return explain(e); }
  updateTag('catalog');
  return { ok: true, message: 'Deleted.', url: '/admin/products' };
}

export async function uploadImage(form: FormData): Promise<{ url: string } | { error: string }> {
  await requireAdmin();
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { error: 'Uploads need BLOB_READ_WRITE_TOKEN. See the README.' };
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose an image.' };
  if (file.size > 4 * 1024 * 1024) return { error: 'Images must be under 4 MB.' };
  // Trust the file's bytes, not its name or claimed type.
  const h = Buffer.from(await file.slice(0, 12).arrayBuffer());
  const type = h.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpeg' : h.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? 'png' : h.subarray(0, 4).toString() === 'RIFF' && h.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null;
  if (!type) return { error: 'Use a JPEG, PNG or WebP image.' };
  try {
    const blob = await put(`products/image.${type}`, file, { access: 'public', addRandomSuffix: true, contentType: `image/${type}` });
    return { url: blob.url };
  } catch (e) { console.error('[upload]', e instanceof Error ? e.message : e); return { error: 'The upload failed. Please try again.' }; }
}

export async function saveCategory(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id') ?? '');
  try {
    if (form.get('intent') === 'delete') await db.category.delete({ where: { id } });
    else {
      const raw = Object.fromEntries(form);
      const d = z.object({ name: required(60), slug, description: text(600), position: int(0, 999), seoTitle: text(70), seoDescription: text(170) }).parse({ ...raw, slug: String(raw.slug || '') || slugify(String(raw.name)) });
      const data = { ...d, seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null };
      await (id ? db.category.update({ where: { id }, data }) : db.category.create({ data }));
    }
  } catch (e) { return explain(e); }
  updateTag('catalog'); revalidatePath('/admin/categories');
  return ok('Saved.');
}

export async function updateOrder(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id'));
  try {
    const d = z.object({
      status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']), trackingCarrier: text(60), trackingNumber: text(80),
      trackingUrl: z.union([z.literal(''), z.url().startsWith('https://', 'Must start with https://')]), adminNotes: text(5000), notify: flag,
    }).parse(Object.fromEntries(form));
    const order = await db.order.findUniqueOrThrow({ where: { id } });
    if (!order.paidAt && d.status !== order.status) {
      if (d.status !== 'CANCELLED') return fail('This order hasn’t been paid, so it can only be cancelled.');
      await settlePending(id, true); // Closes the Stripe page and returns the stock.
      const now = await db.order.findUniqueOrThrow({ where: { id } });
      if (now.status !== 'CANCELLED') return fail('The customer has just paid for this order. Refresh to see it.');
    } else if (order.paidAt && d.status === 'PENDING') return fail('A paid order can’t go back to awaiting payment.');
    const { notify, status, ...rest } = d;
    const updated = await db.order.update({ where: { id }, data: { ...rest, ...(order.paidAt && { status }) }, include: { items: true } });
    if (notify && order.paidAt && status === 'SHIPPED') {
      revalidatePath(`/admin/orders/${id}`);
      return { ok: true, message: 'Saved.', url: `/admin/orders/${id}?saved=${(await sendShipped(updated)) ? 'emailed' : 'no-email'}` };
    }
  } catch (e) { return explain(e); }
  revalidatePath(`/admin/orders/${id}`);
  return { ok: true, message: 'Saved.', url: `/admin/orders/${id}?saved=1` };
}

export async function refundOrder(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id'));
  try {
    const { amount, nonce, restock } = z.object({ amount: money, nonce: z.uuid(), restock: flag }).parse(Object.fromEntries(form));
    const order = await db.order.findUniqueOrThrow({ where: { id }, include: { payments: true, items: true } });
    const intent = order.payments.find((p) => p.paymentIntentId)?.paymentIntentId;
    if (!order.paidAt || !intent) return fail('This order has no payment to refund.');
    if (amount < 1 || amount > order.total - order.refundedTotal) return fail('Enter an amount up to what is left to refund.');
    const stripe = getStripe();
    // The nonce is fixed per page load, so a double click refunds once.
    const refund = await stripe.refunds.create({ payment_intent: intent, amount }, { idempotencyKey: `refund_${id}_${nonce}` });
    if (refund.status === 'failed' || refund.status === 'canceled') return fail('Stripe could not make this refund. Check the Stripe dashboard.');
    const refundId = `restock_${refund.id}`;
    if (restock) {
      await db.$transaction(async (tx) => {
        await tx.webhookEvent.create({ data: { id: refundId, type: 'restock' } });
        for (const i of order.items) if (i.variantId) await tx.inventory.updateMany({ where: { variantId: i.variantId }, data: { quantity: { increment: i.quantity } } });
      }).catch((e) => { if ((e as { code?: string }).code !== 'P2002') throw e; });
    }
    const pi = await stripe.paymentIntents.retrieve(intent, { expand: ['latest_charge'] });
    if (pi.latest_charge && typeof pi.latest_charge !== 'string') await syncRefund(intent, pi.latest_charge.amount_refunded);
  } catch (e) {
    if (e && typeof e === 'object' && 'type' in e && String(e.type).startsWith('Stripe')) return fail(`Stripe refused the refund: ${(e as unknown as Error).message}`);
    return explain(e);
  }
  updateTag('catalog'); revalidatePath(`/admin/orders/${id}`);
  return ok('Refund sent to Stripe.');
}

export async function releaseUnpaid(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id'));
  try { if (await db.payment.count({ where: { orderId: id } })) await settlePending(id, true); else await releaseOrder(id); } catch (e) { return explain(e); }
  revalidatePath(`/admin/orders/${id}`);
  return ok('Done. Stock has been returned if the order was unpaid.');
}

export async function saveDiscount(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id') ?? '');
  try {
    if (form.get('intent') === 'toggle') { const d = await db.discount.findUniqueOrThrow({ where: { id } }); await db.discount.update({ where: { id }, data: { active: !d.active } }); }
    else if (form.get('intent') === 'delete') await db.discount.delete({ where: { id } });
    else {
      const d = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/, 'Use 3 to 40 letters, numbers or hyphens'), type: z.enum(['PERCENT', 'FIXED']), value: required(10), minSubtotal: optionalMoney, maxUses: z.union([z.literal('').transform(() => null), int(1, 1_000_000)]), startsAt: date, endsAt: date }).parse(Object.fromEntries(form));
      const value = d.type === 'PERCENT' ? (/^\d{1,3}$/.test(d.value) ? Number(d.value) : 0) : (parseMoney(d.value) ?? 0);
      if (value < 1 || (d.type === 'PERCENT' && value > 100)) return fail('Enter a whole percentage from 1 to 100, or an amount in pounds.');
      if (d.startsAt && d.endsAt && d.startsAt >= d.endsAt) return fail('The end date must be after the start date.');
      await db.discount.create({ data: { ...d, value, minSubtotal: d.minSubtotal ?? 0 } });
    }
  } catch (e) { return explain(e); }
  revalidatePath('/admin/discounts');
  return ok('Saved.');
}

export async function saveShipping(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id') ?? '');
  try {
    if (form.get('intent') === 'delete') await db.shippingSettings.delete({ where: { id } });
    else {
      const d = z.object({
        name: required(60), price: money, freeOver: optionalMoney, minDays: int(0, 90), maxDays: int(0, 90), active: flag, position: int(0, 99),
        countries: z.string().transform((s) => s.toUpperCase().split(/[\s,]+/).filter(Boolean)).pipe(z.array(z.string().regex(/^[A-Z]{2}$/, 'Use two-letter country codes, such as GB')).min(1, 'Add at least one').max(100)),
      }).parse(Object.fromEntries(form));
      if (d.maxDays < d.minDays) return fail('The longest time must not be shorter than the shortest.');
      await (id ? db.shippingSettings.update({ where: { id }, data: d }) : db.shippingSettings.create({ data: d }));
    }
  } catch (e) { return explain(e); }
  updateTag('settings'); revalidatePath('/admin/shipping');
  return ok('Saved.');
}

export async function savePost(_: ActionState, form: FormData): Result {
  await requireAdmin();
  const id = String(form.get('id') ?? '');
  try {
    if (form.get('intent') === 'delete') { await db.blogPost.delete({ where: { id } }); return { ok: true, message: 'Deleted.', url: '/admin/blog' }; }
    const raw = Object.fromEntries(form);
    const d = z.object({ title: required(150), slug, excerpt: required(300), body: required(50_000), coverUrl: z.union([z.literal('').transform(() => null), imageUrl]), seoTitle: text(70), seoDescription: text(170), published: flag }).parse({ ...raw, slug: String(raw.slug || '') || slugify(String(raw.title)) });
    const before = id ? await db.blogPost.findUniqueOrThrow({ where: { id } }) : null;
    const data = { ...d, seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null, publishedAt: before?.publishedAt ?? (d.published ? new Date() : null) };
    if (!id) { const p = await db.blogPost.create({ data }); return { ok: true, message: 'Created.', url: `/admin/blog/${p.id}` }; }
    await db.blogPost.update({ where: { id }, data });
  } catch (e) { return explain(e); }
  revalidatePath('/admin/blog');
  return ok('Saved.');
}

export async function saveSettings(_: ActionState, form: FormData): Result {
  await requireAdmin();
  try {
    const d = z.object({ announcement: text(160), legalName: text(150), companyNumber: text(20), vatNumber: text(20), address: text(400), supportEmail: z.union([z.literal(''), z.email()]), supportPhone: text(30), returnDays: int(14, 365), returnPostage: text(600), legalReviewed: flag }).parse(Object.fromEntries(form));
    if (d.legalReviewed && (!d.legalName || !d.address || !d.supportEmail || !d.returnPostage)) return fail('Fill in the legal name, address, support email and return postage before marking the policies as reviewed.');
    await db.storeSettings.upsert({ where: { id: 1 }, create: { id: 1, ...d }, update: d });
  } catch (e) { return explain(e); }
  updateTag('settings'); revalidatePath('/admin/settings');
  return ok('Saved.');
}

export async function saveRedirect(_: ActionState, form: FormData): Result {
  await requireAdmin();
  try {
    if (form.get('intent') === 'delete') await db.redirect.delete({ where: { id: String(form.get('id')) } });
    else {
      const path = z.string().trim().max(500).regex(/^\/(?![/\\])[^\s\\]*$/, 'Must be a path on this site, such as /shop');
      const d = z.object({ from: path, to: path }).parse(Object.fromEntries(form));
      if (d.from === d.to || (await db.redirect.findUnique({ where: { from: d.to } }))) return fail('That would send visitors in a loop or through two redirects.');
      await db.redirect.create({ data: d });
    }
  } catch (e) { return explain(e); }
  updateTag('settings'); revalidatePath('/admin/settings');
  return ok('Saved.');
}

export async function toggleMessage(form: FormData) {
  await requireAdmin();
  const m = await db.contactMessage.findUnique({ where: { id: String(form.get('id')) } });
  if (m) await db.contactMessage.update({ where: { id: m.id }, data: { handled: !m.handled } });
  redirect('/admin/messages');
}
