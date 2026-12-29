import Link from 'next/link';
import { Head } from '@/components/admin-ui';
import { STATUS } from '@/components/order-detail';
import { OrderTable } from '@/components/order-table';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

const STATUSES = ['PROCESSING', 'SHIPPED', 'DELIVERED', 'PENDING', 'CANCELLED'] as const;
const PER = 50;

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const q = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.OrderWhereInput = { status, ...(q && { OR: [{ number: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] }) };
  const [orders, total] = await Promise.all([db.order.findMany({ where, orderBy: { createdAt: 'desc' }, take: PER, skip: (page - 1) * PER }), db.order.count({ where })]);
  const link = (n: number) => `/admin/orders?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), page: String(n) })}`;
  return <><Head title="Orders" /><form className="mb-6 flex flex-wrap items-end gap-3"><label><span className="label">Order number or email</span><input name="q" defaultValue={q} className="field" /></label><label><span className="label">Status</span><select name="status" defaultValue={status ?? ''} className="field"><option value="">All</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select></label><button className="btn">Filter</button></form>{orders.length ? <OrderTable orders={orders} admin /> : <p className="text-moss">No orders match.</p>}<div className="mt-6 flex gap-6">{page > 1 && <Link className="link" href={link(page - 1)}>Newer</Link>}{page * PER < total && <Link className="link" href={link(page + 1)}>Older</Link>}</div></>;
}
