import { randomUUID } from 'node:crypto';
import Stripe from 'stripe';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as cron } from '@/app/api/cron/release-stock/route';
import { POST as webhook } from '@/app/api/stripe/webhook/route';
import { db } from '@/lib/db';
import { settlePending, startCheckout, syncRefund, type CheckoutInput } from '@/lib/orders';
import { fakeStripe } from './fake-stripe';

const fake = fakeStripe();
const stripe = new Stripe('sk_test_local');
let categoryId: string, shippingId: string, variantId: string;

const stock = async () => (await db.inventory.findUniqueOrThrow({ where: { variantId } })).quantity;
const input = (o: Partial<CheckoutInput> = {}): CheckoutInput => ({ key: randomUUID(), email: 'Buyer@Example.com', userId: null, lines: [{ variantId, quantity: 2 }], shippingId, discountCode: '', ...o });
const product = (o: { status?: 'ACTIVE' | 'DRAFT'; supplyConfirmed?: boolean } = {}) => {
  const u = randomUUID();
  return db.product.create({ data: { name: 'Coat', slug: u, shortDescription: 's', description: 'd', price: 5000, salePrice: 4000, status: o.status ?? 'ACTIVE', supplyConfirmed: o.supplyConfirmed ?? true, categoryId, variants: { create: { sku: u, size: 'M', inventory: { create: { quantity: 5 } } } } }, include: { variants: true } });
};
const lastOrder = () => db.order.findFirstOrThrow({ orderBy: { createdAt: 'desc' }, include: { items: true, payments: true } });

function send(type: string, object: unknown, id = `evt_${randomUUID()}`, secret = 'whsec_test') {
  const payload = JSON.stringify({ id, object: 'event', type, data: { object } });
  return webhook(new Request('http://x/api/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload, secret }) } }));
}

beforeAll(async () => {
  const [{ name }] = await db.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
  if (!name.endsWith('_test')) throw new Error(`Refusing to run against "${name}": these tests empty their tables.`);
  await new Promise<void>((r) => fake.server.listen(12111, '127.0.0.1', r));
});
afterAll(async () => { fake.server.close(); await db.$disconnect(); });
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Order", "Product", "Category", "Discount", "ShippingSettings", "WebhookEvent" CASCADE');
  categoryId = (await db.category.create({ data: { name: 'C', slug: 'c' } })).id;
  shippingId = (await db.shippingSettings.create({ data: { name: 'Std', price: 495, minDays: 1, maxDays: 2, active: true } })).id;
  variantId = (await product()).variants[0].id;
});

describe('checkout', () => {
  it('uses database prices and reserves stock', async () => {
    const url = await startCheckout(input());
    const o = await lastOrder();
    expect(o).toMatchObject({ subtotal: 8000, shippingTotal: 495, total: 8495, status: 'PENDING', paymentStatus: 'UNPAID', email: 'buyer@example.com' });
    expect(url).toBe(o.payments[0].checkoutUrl);
    expect(await stock()).toBe(3);
  });
  it('makes one order for repeated and simultaneous submits with the same key', async () => {
    const i = input();
    const r = await Promise.allSettled([startCheckout(i), startCheckout(i), startCheckout(i)]);
    expect(r.some((u) => u.status === 'fulfilled')).toBe(true);
    await startCheckout(i);
    expect(await db.order.count()).toBe(1);
    expect(await stock()).toBe(3);
  });
  it('never oversells under concurrent checkouts', async () => {
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => startCheckout(input())));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(2);
    expect(await stock()).toBe(1);
  });
  it('refuses draft products, unknown delivery and bad codes, leaving stock alone', async () => {
    const draft = await product({ status: 'DRAFT' });
    await expect(startCheckout(input({ lines: [{ variantId: draft.variants[0].id, quantity: 1 }] }))).rejects.toThrow('no longer available');
    await expect(startCheckout(input({ shippingId: 'nope' }))).rejects.toThrow('delivery option');
    await expect(startCheckout(input({ discountCode: 'NOPE' }))).rejects.toThrow('not valid');
    expect(await stock()).toBe(5);
    expect(await db.order.count()).toBe(0);
  });
  it('returns stock when Stripe refuses the session', async () => {
    fake.state.failNext = true;
    await expect(startCheckout(input())).rejects.toThrow();
    expect(await stock()).toBe(5);
    expect((await lastOrder()).status).toBe('CANCELLED');
  });
  it('limits a discount to its uses, and gives the use back on cancellation', async () => {
    const lines = [{ variantId, quantity: 1 }];
    const d = await db.discount.create({ data: { code: 'TEN', type: 'PERCENT', value: 10, maxUses: 1 } });
    await startCheckout(input({ discountCode: 'ten', lines }));
    const o = await lastOrder();
    expect(o).toMatchObject({ discountTotal: 400, total: 4095 });
    expect(fake.sessions.get(o.payments[0].stripeSessionId)!.amount_total).toBe(4095);
    await expect(startCheckout(input({ discountCode: 'TEN', lines }))).rejects.toThrow('fully used');
    await settlePending(o.id, true);
    expect((await db.discount.findUniqueOrThrow({ where: { id: d.id } })).usedCount).toBe(0);
    expect(await stock()).toBe(5);
  });
});

describe('webhooks', () => {
  const start = async () => { await startCheckout(input()); return (await lastOrder()).payments[0].stripeSessionId; };

  it('rejects a bad signature', async () => {
    const s = fake.pay(await start());
    expect((await send('checkout.session.completed', s, undefined, 'whsec_wrong')).status).toBe(400);
    expect((await lastOrder()).paymentStatus).toBe('UNPAID');
  });
  it('marks an order paid once, however often it is told', async () => {
    const s = fake.pay(await start());
    const r = await Promise.all([send('checkout.session.completed', s, 'evt_a'), send('checkout.session.completed', s, 'evt_a'), send('checkout.session.completed', s, 'evt_b')]);
    expect(r.map((x) => x.status)).toEqual([200, 200, 200]);
    const o = await lastOrder();
    expect(o).toMatchObject({ paymentStatus: 'PAID', status: 'PROCESSING', shippingName: 'A Tester' });
    expect(o.payments).toHaveLength(1);
    expect(await stock()).toBe(3);
  });
  it('refuses a payment for the wrong amount and lets Stripe retry', async () => {
    const s = { ...fake.pay(await start()), amount_total: 1 };
    expect((await send('checkout.session.completed', s)).status).toBe(500);
    expect((await lastOrder()).paymentStatus).toBe('UNPAID');
    expect(await db.webhookEvent.count()).toBe(0);
  });
  it('returns stock once when a session expires, and never after payment', async () => {
    const s = fake.sessions.get(await start())!;
    await Promise.all([send('checkout.session.expired', s), send('checkout.session.expired', s)]);
    expect(await stock()).toBe(5);
    const paid = fake.pay(await start());
    await send('checkout.session.completed', paid);
    await send('checkout.session.expired', paid);
    expect(await stock()).toBe(3);
  });
  it('still accepts payment after a declined first attempt', async () => {
    const id = await start();
    await send('payment_intent.payment_failed', { id: 'pi_x', metadata: { orderId: (await lastOrder()).id } });
    expect((await lastOrder()).paymentStatus).toBe('FAILED');
    await send('checkout.session.completed', fake.pay(id));
    expect((await lastOrder()).paymentStatus).toBe('PAID');
  });
  it('tracks partial then full refunds, ignoring stale totals', async () => {
    const s = fake.pay(await start());
    await send('checkout.session.completed', s);
    await send('charge.refunded', { payment_intent: s.payment_intent, amount_refunded: 1000 });
    expect(await lastOrder()).toMatchObject({ refundedTotal: 1000, paymentStatus: 'PARTIALLY_REFUNDED' });
    await send('charge.refunded', { payment_intent: s.payment_intent, amount_refunded: 8495 });
    await syncRefund(s.payment_intent as string, 1000);
    expect(await lastOrder()).toMatchObject({ refundedTotal: 8495, paymentStatus: 'REFUNDED' });
  });
});

describe('scheduled release', () => {
  it('needs the secret, frees abandoned orders and rescues paid ones', async () => {
    const run = (auth: string) => cron(new Request('http://x', { headers: { authorization: auth } }));
    expect((await run('Bearer nope')).status).toBe(401);
    const lines = [{ variantId, quantity: 1 }];
    await startCheckout(input({ lines }));
    const abandoned = await lastOrder();
    await startCheckout(input({ lines }));
    const paid = await lastOrder();
    fake.pay(paid.payments[0].stripeSessionId);
    await db.order.updateMany({ data: { createdAt: new Date(Date.now() - 3_600_000) } });
    expect((await run('Bearer cron')).status).toBe(200);
    expect((await db.order.findUniqueOrThrow({ where: { id: abandoned.id } })).status).toBe('CANCELLED');
    expect((await db.order.findUniqueOrThrow({ where: { id: paid.id } })).paymentStatus).toBe('PAID');
    expect(await stock()).toBe(4);
  });
});

describe('database rules', () => {
  it('stops at 50 active products, even when many are activated at once', async () => {
    const r = await Promise.allSettled(Array.from({ length: 55 }, () => product()));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(49);
    expect(await db.product.count({ where: { status: 'ACTIVE' } })).toBe(50);
  });
  it('refuses to activate a product whose supply is not confirmed', async () => {
    await expect(product({ supplyConfirmed: false })).rejects.toThrow();
  });
});
