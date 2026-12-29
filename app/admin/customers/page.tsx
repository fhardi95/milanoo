import Link from 'next/link';
import { Head } from '@/components/admin-ui';
import { formatDate } from '@/components/order-detail';
import { db } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { requireAdmin } from '@/lib/session';

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = (await searchParams).q?.trim() ?? '';
  const users = await db.user.findMany({ where: q ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }] } : {}, orderBy: { createdAt: 'desc' }, take: 200, select: { id: true, name: true, email: true, role: true, createdAt: true } });
  const spend = new Map((await db.order.groupBy({ by: ['userId'], where: { userId: { in: users.map((u) => u.id) }, paidAt: { not: null } }, _sum: { total: true, refundedTotal: true }, _count: true })).map((s) => [s.userId, s]));
  return <><Head title="Customers" /><form className="mb-6 flex gap-3"><input name="q" defaultValue={q} aria-label="Name or email" placeholder="Name or email" className="field max-w-sm" /><button className="btn">Search</button></form><p className="mb-4 text-sm text-moss">People with accounts. Guest orders are under Orders.</p><div className="overflow-x-auto"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Orders</th><th>Spent</th></tr></thead><tbody>{users.map((u) => { const s = spend.get(u.id); return <tr key={u.id}><td><Link className="link" href={`/admin/customers/${u.id}`}>{u.name}</Link>{u.role === 'ADMIN' && ' (admin)'}</td><td>{u.email}</td><td>{formatDate(u.createdAt)}</td><td>{s?._count ?? 0}</td><td>{formatMoney((s?._sum.total ?? 0) - (s?._sum.refundedTotal ?? 0))}</td></tr>; })}</tbody></table></div></>;
}
