import { randomUUID } from 'node:crypto';
import { notFound } from 'next/navigation';
import { refundOrder, releaseUnpaid, updateOrder } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { Check, Field, Head, pounds, SavedNote } from '@/components/admin-ui';
import { OrderDetail, STATUS } from '@/components/order-detail';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export default async function AdminOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const o = await db.order.findUnique({ where: { id: (await params).id }, include: { items: true, payments: true, discount: true } });
  if (!o) notFound();
  const left = o.total - o.refundedTotal;
  const id = <input type="hidden" name="id" value={o.id} />;
  return (
    <div className="max-w-5xl"><Head title={`Order ${o.number}`} /><SavedNote code={(await searchParams).saved} />
      <p className="mb-6"><a className="link" href={`mailto:${o.email}`}>{o.email}</a>{o.discount && <> · Code {o.discount.code}</>}{o.payments[0]?.paymentIntentId && <> · Stripe {o.payments[0].paymentIntentId}</>}</p>
      <OrderDetail order={o} />
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="panel"><h2 className="mb-4 text-xl">Status and dispatch</h2><ActionForm key={o.updatedAt.toISOString()} action={updateOrder} submit="Save" className="space-y-4">{id}
          <label className="block"><span className="label">Status</span><select name="status" className="field" defaultValue={o.status}>{['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select></label>
          <Field name="trackingCarrier" label="Carrier" value={o.trackingCarrier} /><Field name="trackingNumber" label="Tracking number" value={o.trackingNumber} /><Field name="trackingUrl" label="Tracking link" value={o.trackingUrl} placeholder="https://" />
          <Field name="adminNotes" label="Private notes" value={o.adminNotes} area={3} /><Check name="notify" label="Email the customer when saving as dispatched" checked={o.status === 'PROCESSING'} />
        </ActionForm></section>
        {o.paidAt ? (left > 0 && <section className="panel h-fit"><h2 className="mb-4 text-xl">Refund</h2><ActionForm action={refundOrder} submit="Refund" buttonClass="btn btn-danger" confirm="Send this refund to the customer? It can't be undone." className="space-y-4">{id}<input type="hidden" name="nonce" value={randomUUID()} /><Field name="amount" label="Amount (£)" value={pounds(left)} inputMode="decimal" required /><Check name="restock" label="Put every item in this order back into stock" /></ActionForm></section>)
          : o.status === 'PENDING' && <section className="panel h-fit"><h2 className="mb-2 text-xl">Waiting for payment</h2><p className="text-moss">Stock is held for about 30 minutes. This checks with Stripe, then cancels the order if it hasn&apos;t been paid.</p><ActionForm action={releaseUnpaid} submit="Check and release" buttonClass="btn btn-line">{id}</ActionForm></section>}
      </div>
    </div>
  );
}
