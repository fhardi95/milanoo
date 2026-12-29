import { notFound } from 'next/navigation';
import { OrderDetail } from '@/components/order-detail';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await requireUser(`/account/orders/${number}`);
  const order = await db.order.findFirst({ where: { number, userId: user.id }, include: { items: true } });
  if (!order) notFound();
  return <><h1 className="mb-8 text-4xl">Order {order.number}</h1><OrderDetail order={order} /></>;
}
