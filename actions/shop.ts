'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { fail, issue, ok, type ActionState } from '@/lib/action';
import { getProducts, unitPrice } from '@/lib/catalog';
import { db } from '@/lib/db';
import { sendContactNotification } from '@/lib/email';
import { CheckoutError, settlePending, startCheckout } from '@/lib/orders';
import { computeTotals, discountProblem, MAX_QTY } from '@/lib/pricing';
import { allow } from '@/lib/ratelimit';
import { getUser } from '@/lib/session';
import { getSettings, getShippingMethods } from '@/lib/settings';
import { stripeMode } from '@/lib/stripe';

const linesSchema = z.array(z.object({ variantId: z.string().max(40), quantity: z.number().int().min(1).max(MAX_QTY) })).max(50)
  .refine((ls) => new Set(ls.map((l) => l.variantId)).size === ls.length, 'Duplicate items');

export type Quote = {
  lines: { variantId: string; name: string; slug: string; variant: string; image: string | null; unitPrice: number; quantity: number; stock: number }[];
  missing: string[];
  shipping: { id: string; name: string; price: number; freeOver: number | null; minDays: number; maxDays: number }[];
  subtotal: number; discountTotal: number; shippingTotal: number; total: number;
  discountMessage: string | null; discountOk: boolean;
};

/** Prices the visitor's bag from the database. The browser only ever sends variant IDs and quantities. */
export async function quoteBag(rawLines: unknown, shippingId = '', code = ''): Promise<Quote> {
  const parsed = linesSchema.safeParse(rawLines);
  const wanted = parsed.success ? parsed.data : [];
  const [products, methods] = await Promise.all([getProducts(), getShippingMethods()]);
  const index = new Map(products.flatMap((p) => p.variants.map((v) => [v.id, { p, v }] as const)));
  const stock = new Map((await db.inventory.findMany({ where: { variantId: { in: wanted.map((l) => l.variantId) } } })).map((i) => [i.variantId, i.quantity]));

  const lines: Quote['lines'] = [];
  const missing: string[] = [];
  for (const l of wanted) {
    const hit = index.get(l.variantId);
    if (!hit) { missing.push(l.variantId); continue; }
    lines.push({
      variantId: l.variantId, name: hit.p.name, slug: hit.p.slug, variant: [hit.v.colour, hit.v.size].filter(Boolean).join(' / '),
      image: hit.p.images[0]?.url ?? null, unitPrice: unitPrice(hit.p), quantity: l.quantity, stock: stock.get(l.variantId) ?? 0,
    });
  }

  const subtotal = computeTotals(lines, null, null).subtotal;
  let discount = null, discountMessage: string | null = null;
  const trimmed = String(code).trim().toUpperCase().slice(0, 40);
  if (trimmed) {
    if (!(await allow('discount', 30, 600))) discountMessage = 'Too many attempts. Please try again in a few minutes.';
    else {
      discount = await db.discount.findUnique({ where: { code: trimmed } });
      discountMessage = discountProblem(discount, subtotal);
      if (discountMessage) discount = null;
    }
  }
  const method = methods.find((m) => m.id === shippingId) ?? null;
  return {
    lines, missing,
    shipping: methods.map(({ id, name, price, freeOver, minDays, maxDays }) => ({ id, name, price, freeOver, minDays, maxDays })),
    ...computeTotals(lines, discount, method),
    discountMessage: discount ? 'Code applied.' : discountMessage, discountOk: Boolean(discount),
  };
}

const checkoutSchema = z.object({
  key: z.uuid(),
  replaces: z.uuid().optional(),
  email: z.email('Enter a valid email address').max(200),
  lines: linesSchema.min(1, 'Your bag is empty'),
  shippingId: z.string().min(1, 'Choose a delivery option').max(40),
  discountCode: z.string().trim().max(40),
  terms: z.literal(true, 'Please accept the terms of sale'),
});

export async function checkout(input: unknown): Promise<{ url: string } | { error: string }> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (stripeMode() === 'off' || stripeMode() === 'live-blocked') return { error: 'Card payment is not available yet. You have not been charged.' };
  if (!(await allow('checkout', 15, 600))) return { error: 'Too many attempts. Please wait a few minutes and try again.' };
  const { key, email, lines, shippingId, discountCode, replaces } = parsed.data;
  const data = { key, email, lines, shippingId, discountCode };
  try {
    if (replaces && replaces !== data.key) {
      // The customer came back and changed something: free what the earlier attempt was holding.
      const old = await db.order.findUnique({ where: { checkoutKey: replaces }, select: { id: true, paymentStatus: true } });
      if (old && ['UNPAID', 'FAILED'].includes(old.paymentStatus)) await settlePending(old.id, true);
    }
    const user = await getUser();
    return { url: await startCheckout({ ...data, userId: user?.id ?? null }) };
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message };
    console.error('[checkout]', e instanceof Error ? e.message : e);
    return { error: 'We could not start your payment. You have not been charged. Please try again.' };
  }
}

export async function cancelCheckout(token: string) {
  if (!/^[0-9a-f]{48}$/.test(token)) return;
  const order = await db.order.findUnique({ where: { token }, select: { id: true, paymentStatus: true } });
  if (!order || !['UNPAID', 'FAILED'].includes(order.paymentStatus)) return;
  try { await settlePending(order.id, true); } catch (e) { console.error('[checkout] cancel', e instanceof Error ? e.message : e); }
}

export async function toggleWishlist(productId: string): Promise<{ signedIn: boolean; saved: boolean }> {
  const user = await getUser();
  if (!user) return { signedIn: false, saved: false };
  const wishlist = await db.wishlist.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
  const { count } = await db.wishlistItem.deleteMany({ where: { wishlistId: wishlist.id, productId } });
  if (count === 0) {
    const product = await db.product.findFirst({ where: { id: productId, status: 'ACTIVE' }, select: { id: true } });
    if (product) await db.wishlistItem.create({ data: { wishlistId: wishlist.id, productId } });
  }
  revalidatePath('/wishlist');
  return { signedIn: true, saved: count === 0 };
}

export async function isSaved(productId: string) {
  const user = await getUser();
  return user ? (await db.wishlistItem.count({ where: { productId, wishlist: { userId: user.id } } })) > 0 : false;
}

export async function sendContact(_: ActionState, form: FormData): Promise<ActionState> {
  if (form.get('website')) return ok('Thank you. Your message has been sent.'); // Honeypot.
  const parsed = z.object({ name: z.string().trim().min(1).max(100), email: z.email().max(200), subject: z.string().trim().min(1).max(150), message: z.string().trim().min(10, 'Please write a little more').max(5000) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(issue(parsed.error));
  if (!(await allow('contact', 5, 3600))) return fail('You have sent several messages already. Please try again later.');
  await db.contactMessage.create({ data: parsed.data });
  const { supportEmail } = await getSettings();
  if (supportEmail) await sendContactNotification(supportEmail, parsed.data);
  return ok('Thank you. Your message has been received.');
}

export async function trackOrder(_: ActionState, form: FormData): Promise<ActionState & { url?: string } | null> {
  if (!(await allow('track', 10, 600))) return fail('Too many attempts. Please try again in a few minutes.');
  const number = String(form.get('number') ?? '').trim().toUpperCase();
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const order = number && email ? await db.order.findFirst({ where: { number, email }, select: { token: true } }) : null;
  if (!order) return fail('No order matches that number and email address. Check both against your confirmation email.');
  return { ok: true, message: 'Order found.', url: `/order-confirmation/${order.token}` };
}
