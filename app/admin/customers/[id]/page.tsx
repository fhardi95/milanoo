import { notFound } from 'next/navigation';
import { Head } from '@/components/admin-ui';
import { OrderTable } from '@/components/order-table';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const u = await db.user.findUnique({ where: { id: (await params).id }, select: { name: true, email: true, addresses: true, orders: { orderBy: { createdAt: 'desc' }, take: 100 } } });
  if (!u) notFound();
  return <><Head title={u.name} /><p className="mb-8"><a className="link" href={`mailto:${u.email}`}>{u.email}</a></p><h2 className="mb-3 text-xl">Orders</h2>{u.orders.length ? <OrderTable orders={u.orders} admin /> : <p className="text-moss">None yet.</p>}<h2 className="mt-8 mb-3 text-xl">Addresses</h2>{u.addresses.map((a) => <p key={a.id} className="mb-2">{[a.fullName, a.line1, a.line2, a.city, a.county, a.postcode].filter(Boolean).join(', ')}</p>)}{u.addresses.length === 0 && <p className="text-moss">None saved.</p>}</>;
}
