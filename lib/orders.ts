import 'server-only';
import { randomBytes, randomInt } from 'node:crypto';
import type Stripe from 'stripe';
import type { Prisma } from '@/generated/prisma/client';
import { db } from './db';
import { sendOrderConfirmation } from './email';
import { computeTotals, discountProblem } from './pricing';
import { SITE_URL } from './site';
import { getStripe } from './stripe';

/** Message is safe to show to the customer. */
export class CheckoutError extends Error {}

const RESERVATION_MINUTES = 31; // Stripe's minimum session lifetime is 30 minutes.
const orderNumber = () => 'TV' + Array.from({ length: 8 }, () => '23456789ABCDEFGHJKMNPQRSTVWXYZ'[randomInt(30)]).join('');

export type CheckoutInput = {
  key: string;
  email: string;
  userId: string | null;
  lines: { variantId: string; quantity: number }[];
  shippingId: string;
  discountCode: string;
};

/** Reserves stock, records a pending order and returns the URL the customer should go to next. */
export async function startCheckout(input: CheckoutInput): Promise<string> {
  const previous = await db.order.findUnique({ where: { checkoutKey: input.key }, include: { payments: true } });
  if (previous) return resume(previous);

  let order;
  try {
    order = await db.$transaction((tx) => reserve(tx, input));
  } catch (e) {
    // Two submits with the same key at once: the unique constraint lets only one through.
    if ((e as { code?: string }).code === 'P2002') {
      const twin = await db.order.findUnique({ where: { checkoutKey: input.key }, include: { payments: true } });
      if (twin) return resume(twin);
    }
    throw e;
  }

  try {
    const stripe = getStripe();
    const discounts = order.discountTotal
      ? [{ coupon: (await stripe.coupons.create({ amount_off: order.discountTotal, currency: 'gbp', duration: 'once', max_redemptions: 1, name: 'Discount' }, { idempotencyKey: `coupon_${order.id}` })).id }]
      : undefined;
    const session = await stripe.checkout.sessions.create(
      {
        mode: 'payment',
        allowed_payment_method_types: ['card'], // Includes Apple Pay and Google Pay on supported devices.
        adaptive_pricing: { enabled: false }, // Always charge in GBP so the paid amount can be checked.
        customer_email: order.email,
        client_reference_id: order.id,
        metadata: { orderId: order.id },
        payment_intent_data: { metadata: { orderId: order.id }, description: `Tavirae order ${order.number}` },
        line_items: order.items.map((i) => ({
          quantity: i.quantity,
          price_data: {
            currency: 'gbp',
            unit_amount: i.unitPrice,
            product_data: { name: i.productName, description: i.variantName || undefined, images: i.imageUrl ? [i.imageUrl] : undefined },
          },
        })),
        discounts,
        shipping_address_collection: { allowed_countries: order.countries as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] },
        shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', display_name: order.shippingMethod, fixed_amount: { amount: order.shippingTotal, currency: 'gbp' } } }],
        expires_at: Math.floor(Date.now() / 1000) + RESERVATION_MINUTES * 60,
        success_url: `${SITE_URL}/checkout/success?order=${order.token}`,
        cancel_url: `${SITE_URL}/checkout/cancelled?order=${order.token}`,
      },
      { idempotencyKey: `session_${order.id}` },
    );
    await db.payment.create({ data: { orderId: order.id, stripeSessionId: session.id, checkoutUrl: session.url, amount: order.total } });
    return session.url!;
  } catch (e) {
    await releaseOrder(order.id);
    throw e;
  }
}

function resume(order: { token: string; paymentStatus: string; status: string; payments: { checkoutUrl: string | null }[] }) {
  if (!['UNPAID', 'FAILED'].includes(order.paymentStatus)) return `/order-confirmation/${order.token}`;
  const url = order.payments[0]?.checkoutUrl;
  if (order.status === 'PENDING' && url) return url;
  throw new CheckoutError('That checkout has ended. Please refresh the page and try again.');
}

async function reserve(tx: Prisma.TransactionClient, input: CheckoutInput) {
  const variants = await tx.productVariant.findMany({
    where: { id: { in: input.lines.map((l) => l.variantId) }, product: { status: 'ACTIVE' } },
    include: { product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));
  // A fixed order prevents two checkouts deadlocking on the same rows.
  const lines = input.lines.toSorted((a, b) => a.variantId.localeCompare(b.variantId)).map((l) => {
    const variant = byId.get(l.variantId);
    if (!variant) throw new CheckoutError('An item in your bag is no longer available. Please review your bag.');
    return { variant, quantity: l.quantity, unitPrice: variant.product.salePrice ?? variant.product.price };
  });

  for (const l of lines) {
    const { count } = await tx.inventory.updateMany({
      where: { variantId: l.variant.id, quantity: { gte: l.quantity } },
      data: { quantity: { decrement: l.quantity } },
    });
    if (count === 0) throw new CheckoutError(`We don't have ${l.quantity} of "${l.variant.product.name}" in stock. Please update your bag.`);
  }

  const shipping = await tx.shippingSettings.findFirst({ where: { id: input.shippingId, active: true } });
  if (!shipping) throw new CheckoutError('Please choose a delivery option.');

  const subtotal = computeTotals(lines, null, null).subtotal;
  let discount = null;
  if (input.discountCode) {
    discount = await tx.discount.findUnique({ where: { code: input.discountCode.toUpperCase() } });
    const problem = discountProblem(discount, subtotal);
    if (problem) throw new CheckoutError(problem);
    const claimed = await tx.$executeRaw`UPDATE "Discount" SET "usedCount" = "usedCount" + 1 WHERE "id" = ${discount!.id} AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
    if (claimed === 0) throw new CheckoutError('This code has been fully used.');
  }

  const totals = computeTotals(lines, discount, shipping);
  if (totals.total < 30) throw new CheckoutError('The order total must be at least £0.30.');

  const order = await tx.order.create({
    data: {
      number: orderNumber(),
      token: randomBytes(24).toString('hex'),
      checkoutKey: input.key,
      userId: input.userId,
      email: input.email.toLowerCase(),
      ...totals,
      shippingMethod: shipping.name,
      discountId: discount?.id,
      items: {
        create: lines.map((l) => ({
          variantId: l.variant.id,
          productId: l.variant.productId,
          productName: l.variant.product.name,
          variantName: [l.variant.colour, l.variant.size].filter(Boolean).join(' / '),
          sku: l.variant.sku,
          imageUrl: l.variant.product.images[0]?.url,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
        })),
      },
    },
    include: { items: true },
  });
  return { ...order, countries: shipping.countries };
}

/** Cancels an unpaid order and returns its stock and discount use. Safe to call repeatedly. */
export async function releaseOrder(orderId: string) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: 'PENDING', paymentStatus: { in: ['UNPAID', 'FAILED'] } },
      data: { status: 'CANCELLED' },
    });
    if (count === 0) return false;
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: { orderBy: { variantId: 'asc' } } } });
    for (const i of order.items) {
      if (i.variantId) await tx.inventory.updateMany({ where: { variantId: i.variantId }, data: { quantity: { increment: i.quantity } } });
    }
    if (order.discountId) await tx.discount.updateMany({ where: { id: order.discountId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
    return true;
  });
}

/** Records a verified payment exactly once. Only call with a session obtained from Stripe. */
export async function markPaid(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId;
  if (!orderId || session.payment_status !== 'paid') return;
  const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
  const shipTo = session.collected_information?.shipping_details;

  const paid = await db.$transaction(async (tx) => {
    const before = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!before) return null;
    if (session.amount_total !== before.total || session.currency !== 'gbp') {
      throw new Error(`Amount mismatch on order ${before.number}`);
    }
    const { count } = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: { in: ['UNPAID', 'FAILED'] } },
      data: { paymentStatus: 'PAID', status: 'PROCESSING', paidAt: new Date(), shippingName: shipTo?.name, shippingAddress: shipTo?.address ? { ...shipTo.address } : undefined },
    });
    if (count === 0) return null;
    if (before.status === 'CANCELLED') {
      // Stock was already released, so take it back where possible and flag the order.
      let short = false;
      for (const i of before.items) {
        const r = i.variantId ? await tx.inventory.updateMany({ where: { variantId: i.variantId, quantity: { gte: i.quantity } }, data: { quantity: { decrement: i.quantity } } }) : { count: 0 };
        if (r.count === 0) short = true;
      }
      await tx.order.update({ where: { id: orderId }, data: { adminNotes: `Paid after the reservation ended.${short ? ' Some items may be out of stock: check before dispatch.' : ''}` } });
    }
    await tx.payment.upsert({
      where: { stripeSessionId: session.id },
      create: { orderId, stripeSessionId: session.id, paymentIntentId, amount: before.total, status: 'PAID' },
      update: { paymentIntentId, status: 'PAID' },
    });
    return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
  });
  if (paid) await sendOrderConfirmation(paid);
}

/** Copies Stripe's own refunded total, so repeated or out-of-order calls are harmless. */
export async function syncRefund(paymentIntentId: string, amountRefunded: number) {
  await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { paymentIntentId } });
    if (!payment) return;
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${payment.orderId} FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId } });
    const refundedTotal = Math.min(order.total, Math.max(order.refundedTotal, amountRefunded));
    if (refundedTotal === 0) return;
    const status = refundedTotal >= order.total ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
    await tx.order.update({ where: { id: order.id }, data: { refundedTotal, paymentStatus: status } });
    await tx.payment.update({ where: { id: payment.id }, data: { status } });
  });
}

/** Closes out one unpaid order after asking Stripe what really happened to it. */
export async function settlePending(orderId: string, expireNow: boolean) {
  const payment = await db.payment.findFirst({ where: { orderId } });
  if (!payment) return releaseOrder(orderId);
  const stripe = getStripe();
  let session = await stripe.checkout.sessions.retrieve(payment.stripeSessionId);
  if (session.status === 'open' && expireNow) session = await stripe.checkout.sessions.expire(session.id);
  if (session.status === 'complete') return markPaid(session);
  if (session.status === 'expired') return releaseOrder(orderId);
}

export async function settleStaleOrders() {
  const stale = await db.order.findMany({
    where: { status: 'PENDING', paymentStatus: { in: ['UNPAID', 'FAILED'] }, createdAt: { lt: new Date(Date.now() - 40 * 60_000) } },
    select: { id: true, number: true },
    take: 100,
  });
  for (const o of stale) {
    try {
      await settlePending(o.id, true);
    } catch (e) {
      console.error(`[orders] Could not settle ${o.number}:`, e instanceof Error ? e.message : e);
    }
  }
  return stale.length;
}
