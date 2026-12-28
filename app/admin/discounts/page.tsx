import { saveDiscount } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { day, Field, Head } from '@/components/admin-ui';
import { db } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { requireAdmin } from '@/lib/session';

export default async function Discounts() {
  await requireAdmin();
  const list = await db.discount.findMany({ orderBy: { createdAt: 'desc' } });
  const act = (id: string, intent: string, label: string, confirm?: string) => <ActionForm action={saveDiscount} submit={label} buttonClass="link" confirm={confirm}><input type="hidden" name="id" value={id} /><input type="hidden" name="intent" value={intent} /></ActionForm>;
  return <><Head title="Discounts" />{list.length > 0 && <div className="mb-10 overflow-x-auto"><table className="table"><thead><tr><th>Code</th><th>Value</th><th>Minimum</th><th>Used</th><th>Dates</th><th>State</th><th /></tr></thead><tbody>{list.map((d) => <tr key={d.id}><td className="font-medium">{d.code}</td><td>{d.type === 'PERCENT' ? `${d.value}%` : formatMoney(d.value)}</td><td>{d.minSubtotal ? formatMoney(d.minSubtotal) : 'None'}</td><td>{d.usedCount}{d.maxUses && ` of ${d.maxUses}`}</td><td>{day(d.startsAt) || 'Now'} to {day(d.endsAt) || 'no end'}</td><td>{d.active ? 'On' : 'Off'}</td><td><div className="flex gap-5 *:-mt-5">{act(d.id, 'toggle', d.active ? 'Turn off' : 'Turn on')}{act(d.id, 'delete', 'Delete', `Delete ${d.code}?`)}</div></td></tr>)}</tbody></table></div>}
    <h2 className="mb-4 text-xl">Add a code</h2><ActionForm action={saveDiscount} submit="Add code" resetOnSuccess className="max-w-3xl"><div className="grid gap-4 md:grid-cols-3"><Field name="code" label="Code" required /><label><span className="label">Type</span><select name="type" className="field"><option value="PERCENT">Percentage</option><option value="FIXED">Pounds off</option></select></label><Field name="value" label="Value" required hint="10 means 10% or £10." /><Field name="minSubtotal" label="Minimum spend (£)" /><Field name="maxUses" label="Total uses allowed" type="number" min={1} /><span /><Field name="startsAt" label="Starts" type="date" /><Field name="endsAt" label="Ends" type="date" hint="Stops at the start of this day." /></div></ActionForm></>;
}
