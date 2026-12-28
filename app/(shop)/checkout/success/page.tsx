import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { KeepChecking, PaidRedirect } from '@/components/checkout-return';
import { PageTitle } from '@/components/shop';
import { db } from '@/lib/db';
import { settlePending } from '@/lib/orders';

export const metadata: Metadata = { title: 'Payment', robots: { index: false }, referrer: 'no-referrer' };

/** Arriving here proves nothing by itself: the order is only paid once Stripe says so. */
export default async function Success({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const token = (await searchParams).order;
  const load = () => (typeof token === 'string' ? db.order.findUnique({ where: { token } }) : null);
  let order = await load();
  if (!order) notFound();
  if (!order.paidAt && order.status === 'PENDING') {
    try { await settlePending(order.id, false); order = (await load())!; } catch (e) { console.error('[checkout] success', e instanceof Error ? e.message : e); }
  }
  if (order.paidAt) return <><PageTitle title="Payment received">Taking you to your order…</PageTitle><PaidRedirect href={`/order-confirmation/${order.token}`} /></>;
  if (order.status === 'CANCELLED') return <PageTitle title="This checkout has ended">No payment was recorded for order {order.number}. If your bank shows a charge, contact us with that number.</PageTitle>;
  return <><PageTitle title="Confirming your payment">This usually takes a few seconds. Your order number is {order.number}. We&apos;ll email you once it&apos;s confirmed, so you can also close this page.</PageTitle><KeepChecking /></>;
}
