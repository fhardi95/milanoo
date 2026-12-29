import { addAddress, updateAddress } from '@/actions/account';
import { ActionForm } from '@/components/action-form';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

const FIELDS = [['fullName', 'Full name', 'name', true], ['line1', 'Address line 1', 'address-line1', true], ['line2', 'Address line 2 (optional)', 'address-line2', false], ['city', 'Town or city', 'address-level2', true], ['county', 'County (optional)', 'address-level1', false], ['postcode', 'Postcode', 'postal-code', true]] as const;

export default async function Addresses() {
  const user = await requireUser('/account/addresses');
  const list = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] });
  return (
    <>
      <h1 className="mb-8 text-4xl">Addresses</h1>
      <div className="mb-12 grid gap-4 md:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className="panel"><address className="not-italic">{[a.fullName, a.line1, a.line2, a.city, a.county, a.postcode].filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}</address>
            <form action={updateAddress} className="mt-4 flex gap-5 text-sm"><input type="hidden" name="id" value={a.id} />{a.isDefault ? <span className="text-moss">Default address</span> : <button className="link" name="intent" value="default">Make default</button>}<button className="link" name="intent" value="delete">Delete</button></form></div>
        ))}
      </div>
      <h2 className="mb-5 text-2xl">Add an address</h2>
      <ActionForm action={addAddress} submit="Save address" resetOnSuccess className="max-w-md space-y-4">
        {FIELDS.map(([n, l, auto, req]) => <div key={n}><label className="label" htmlFor={n}>{l}</label><input id={n} name={n} className="field" autoComplete={auto} required={req} /></div>)}
      </ActionForm>
    </>
  );
}
