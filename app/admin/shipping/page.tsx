import { saveShipping } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { Check, Field, Head, pounds } from '@/components/admin-ui';
import type { ShippingSettings } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

const Fields = ({ m }: { m?: ShippingSettings }) => <div className="grid gap-4 md:grid-cols-3">{m && <input type="hidden" name="id" value={m.id} />}<Field name="name" label="Name" value={m?.name} required /><Field name="price" label="Price (£)" value={pounds(m?.price)} required /><Field name="freeOver" label="Free over (£)" value={pounds(m?.freeOver)} /><Field name="minDays" label="Shortest time (working days)" type="number" min={0} value={m?.minDays} required /><Field name="maxDays" label="Longest time (working days)" type="number" min={0} value={m?.maxDays} required /><Field name="position" label="Order in list" type="number" min={0} value={m?.position ?? 0} /><Field name="countries" label="Countries" value={m?.countries.join(', ') ?? 'GB'} hint="Two-letter codes, separated by commas." /><div className="self-center"><Check name="active" label="Offer at checkout" checked={m?.active} /></div></div>;

export default async function Shipping() {
  await requireAdmin();
  const list = await db.shippingSettings.findMany({ orderBy: { position: 'asc' } });
  return <div className="max-w-4xl"><Head title="Shipping" />{list.map((m) => <section key={m.id} className="panel mb-6"><h2 className="mb-4 text-xl">{m.name} <span className="font-sans text-sm text-moss">{m.active ? 'Active' : 'Off'}</span></h2><ActionForm action={saveShipping} submit="Save"><Fields m={m} /></ActionForm><ActionForm action={saveShipping} submit="Delete" buttonClass="link text-sm" confirm={`Delete ${m.name}?`}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="intent" value="delete" /></ActionForm></section>)}<h2 className="mt-10 mb-4 text-xl">Add a delivery option</h2><ActionForm action={saveShipping} submit="Add option" resetOnSuccess><Fields /></ActionForm></div>;
}
