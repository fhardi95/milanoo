import type Stripe from 'stripe';
import { db } from '@/lib/db';
import { markPaid, releaseOrder, syncRefund } from '@/lib/orders';
import { getStripe } from '@/lib/stripe';

export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response('Bad request', { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response('Invalid signature', { status: 400 });
  }

  if (await db.webhookEvent.findUnique({ where: { id: event.id } })) return Response.json({ duplicate: true });

  try {
    await handle(event);
    // Recorded only after success so Stripe retries failures. Each handler is itself safe to repeat.
    await db.webhookEvent.createMany({ data: [{ id: event.id, type: event.type }], skipDuplicates: true });
  } catch (e) {
    console.error(`[webhook] ${event.type} ${event.id}:`, e instanceof Error ? e.message : e);
    return new Response('Processing failed', { status: 500 });
  }
  return Response.json({ received: true });
}

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      return markPaid(event.data.object);
    case 'checkout.session.async_payment_failed':
    case 'checkout.session.expired': {
      const orderId = event.data.object.metadata?.orderId;
      if (orderId) await releaseOrder(orderId);
      return;
    }
    case 'payment_intent.payment_failed': {
      // The customer can still retry on the same Stripe page, so the stock stays reserved.
      const orderId = event.data.object.metadata?.orderId;
      if (orderId) await db.order.updateMany({ where: { id: orderId, paymentStatus: 'UNPAID' }, data: { paymentStatus: 'FAILED' } });
      return;
    }
    case 'charge.refunded': {
      const intent = event.data.object.payment_intent;
      if (intent) await syncRefund(typeof intent === 'string' ? intent : intent.id, event.data.object.amount_refunded);
    }
  }
}
