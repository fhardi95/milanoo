import { OrderTable } from '@/components/order-table';
import { Nothing } from '@/components/shop';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

export default async function Orders() {
  const user = await requireUser('/account/orders');
  const orders = await db.order.findMany({ where: { userId: user.id, paidAt: { not: null } }, orderBy: { createdAt: 'desc' }, take: 100 });
  return <><h1 className="mb-8 text-4xl">Orders</h1>{orders.length ? <OrderTable orders={orders} /> : <Nothing title="No orders yet">When you order while signed in, it appears here.</Nothing>}</>;
}
