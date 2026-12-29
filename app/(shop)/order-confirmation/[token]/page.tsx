import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderDetail } from '@/components/order-detail';
import { PageTitle } from '@/components/shop';
import { db } from '@/lib/db';

export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' };

export default async function OrderConfirmation({ params }: { params: Promise<{ token: string }> }) {
  const order = await db.order.findUnique({ where: { token: (await params).token }, include: { items: true } });
  if (!order) notFound();
  return <><PageTitle title={order.paidAt ? 'Thank you for your order' : `Order ${order.number}`}>{order.paidAt && <>Your order number is <b className="font-medium text-ink">{order.number}</b>. Keep this page or the number to check progress.</>}</PageTitle><div className="wrap pb-24"><OrderDetail order={order} /></div></>;
}
