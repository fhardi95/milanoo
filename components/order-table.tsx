import Link from 'next/link';
import type { Order } from '@/generated/prisma/client';
import { formatMoney } from '@/lib/money';
import { formatDate, STATUS } from './order-detail';

export function OrderTable({ orders, admin }: { orders: Order[]; admin?: boolean }) {
  return (
    <div className="overflow-x-auto"><table className="table"><thead><tr><th>Order</th><th>Date</th>{admin && <th>Customer</th>}<th>Status</th><th>Payment</th><th className="text-right!">Total</th></tr></thead>
      <tbody>{orders.map((o) => <tr key={o.id}><td><Link className="link font-medium" href={admin ? `/admin/orders/${o.id}` : `/account/orders/${o.number}`}>{o.number}</Link></td><td className="whitespace-nowrap">{formatDate(o.createdAt)}</td>{admin && <td>{o.email}</td>}<td>{STATUS[o.status]}</td><td>{STATUS[o.paymentStatus]}</td><td className="text-right tabular-nums">{formatMoney(o.total)}</td></tr>)}</tbody></table></div>
  );
}
