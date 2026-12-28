import Link from 'next/link';
import { OrderTable } from '@/components/order-table';
import { Nothing } from '@/components/shop';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

export default async function Account() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id, paidAt: { not: null } }, orderBy: { createdAt: 'desc' }, take: 3 });
  return <><h1 className="text-4xl">Hello, {user.name.split(' ')[0]}</h1><h2 className="mt-10 mb-4 text-2xl">Recent orders</h2>{orders.length ? <><OrderTable orders={orders} /><Link className="link mt-5 inline-block" href="/account/orders">All orders</Link></> : <Nothing title="No orders yet">When you order while signed in, it appears here.</Nothing>}</>;
}
