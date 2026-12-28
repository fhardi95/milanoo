import Link from 'next/link';
import { Head, RevenueChart } from '@/components/admin-ui';
import { OrderTable } from '@/components/order-table';
import { db } from '@/lib/db';
import { emailConfigured } from '@/lib/email';
import { formatMoney } from '@/lib/money';
import { requireAdmin } from '@/lib/session';
import { stripeMode } from '@/lib/stripe';

export default async function Dashboard() {
  await requireAdmin();
  const paid = { paidAt: { not: null } };
  const [sum, orders, pending, completed, customers, recent, daily, best, low, settings, shipping, active, unread] = await Promise.all([
    db.order.aggregate({ where: paid, _sum: { total: true, refundedTotal: true } }),
    db.order.count({ where: paid }),
    db.order.count({ where: { ...paid, status: 'PROCESSING' } }),
    db.order.count({ where: { ...paid, status: 'DELIVERED' } }),
    db.user.count({ where: { role: 'CUSTOMER' } }),
    db.order.findMany({ where: paid, orderBy: { createdAt: 'desc' }, take: 8 }),
    db.$queryRaw<{ day: string; total: number }[]>`
      SELECT to_char(d, 'YYYY-MM-DD') AS day, coalesce(sum(o."total" - o."refundedTotal"), 0)::int AS total
      FROM generate_series((now() AT TIME ZONE 'Europe/London')::date - 29, (now() AT TIME ZONE 'Europe/London')::date, interval '1 day') d
      LEFT JOIN "Order" o ON (o."paidAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/London')::date = d::date
      GROUP BY d ORDER BY d`,
    db.orderItem.groupBy({ by: ['productId', 'productName'], where: { order: paid }, _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 5 }),
    db.$queryRaw<{ id: string; name: string; sku: string; quantity: number }[]>`
      SELECT p."id", p."name", v."sku", i."quantity" FROM "Inventory" i JOIN "ProductVariant" v ON v."id" = i."variantId" JOIN "Product" p ON p."id" = v."productId"
      WHERE p."status" = 'ACTIVE' AND i."quantity" <= i."lowStockThreshold" ORDER BY i."quantity" LIMIT 10`,
    db.storeSettings.findUnique({ where: { id: 1 } }),
    db.shippingSettings.count({ where: { active: true } }),
    db.product.count({ where: { status: 'ACTIVE' } }),
    db.contactMessage.count({ where: { handled: false } }),
  ]);
  const revenue = (sum._sum.total ?? 0) - (sum._sum.refundedTotal ?? 0);
  const mode = stripeMode();
  const todo = [
    [active === 0, 'No products are active. Confirm supply, then publish some.', '/admin/products'],
    [shipping === 0, 'No delivery option is active, so nobody can check out.', '/admin/shipping'],
    [mode === 'off', 'Stripe is not connected.', '/admin/settings'],
    [mode === 'test', 'Stripe is in test mode. No real money is taken.', '/admin/settings'],
    [mode === 'live-blocked', 'A live Stripe key is set but STRIPE_LIVE_ENABLED is not "true".', '/admin/settings'],
    [!emailConfigured(), 'Email is not connected. Confirmations and password resets are not being sent.', '/admin/settings'],
    [!settings?.legalReviewed, 'Policies are still marked as drafts and hidden from search engines.', '/admin/settings'],
  ].filter(([show]) => show) as [boolean, string, string][];
  return (
    <>
      <Head title="Dashboard" />
      {todo.length > 0 && <section className="mb-8 bg-mist p-5"><h2 className="mb-2 text-xl">Before you open</h2><ul className="space-y-1">{todo.map(([, t, h]) => <li key={t}><Link className="link" href={h}>{t}</Link></li>)}</ul></section>}
      <dl className="mb-8 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-6">{[['Revenue after refunds', formatMoney(revenue)], ['Paid orders', orders], ['To dispatch', pending], ['Delivered', completed], ['Average order', orders ? formatMoney(Math.round(revenue / orders)) : '–'], ['Customer accounts', customers]].map(([l, v]) => <div key={l} className="bg-white p-4"><dt className="text-sm text-moss">{l}</dt><dd className="mt-1 text-2xl">{v}</dd></div>)}</dl>
      <section className="panel mb-8"><h2 className="text-xl">Revenue, last 30 days</h2><RevenueChart data={daily} /></section>
      <div className="mb-8 grid gap-8 xl:grid-cols-2">
        <section className="panel"><h2 className="mb-3 text-xl">Best-selling products</h2>{best.length ? <table className="table"><tbody>{best.map((b) => <tr key={b.productId + b.productName}><td>{b.productName}</td><td className="text-right">{b._sum.quantity} sold</td></tr>)}</tbody></table> : <p className="text-moss">No sales yet.</p>}</section>
        <section className="panel"><h2 className="mb-3 text-xl">Low stock</h2>{low.length ? <table className="table"><tbody>{low.map((l) => <tr key={l.sku}><td><Link className="link" href={`/admin/products/${l.id}`}>{l.name}</Link><span className="block text-moss">{l.sku}</span></td><td className="text-right">{l.quantity === 0 ? 'Sold out' : `${l.quantity} left`}</td></tr>)}</tbody></table> : <p className="text-moss">Nothing is running low.</p>}</section>
      </div>
      {unread > 0 && <p className="mb-8"><Link className="link" href="/admin/messages">{unread} customer {unread === 1 ? 'message needs' : 'messages need'} a reply</Link></p>}
      <section><h2 className="mb-3 text-xl">Recent sales</h2>{recent.length ? <OrderTable orders={recent} admin /> : <p className="text-moss">No sales yet.</p>}</section>
    </>
  );
}
