import { saveRedirect, saveSettings } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { Check, Field, Head } from '@/components/admin-ui';
import { db } from '@/lib/db';
import { emailConfigured } from '@/lib/email';
import { requireAdmin } from '@/lib/session';
import { stripeMode } from '@/lib/stripe';

const MODE = { off: 'Not connected', test: 'Test mode', live: 'Live', 'live-blocked': 'Live key present, not enabled' };

export default async function Settings() {
  await requireAdmin();
  const [s, redirects] = await Promise.all([db.storeSettings.findUnique({ where: { id: 1 } }), db.redirect.findMany({ orderBy: { from: 'asc' } })]);
  return (
    <div className="max-w-3xl"><Head title="Settings" />
      <dl className="mb-8 grid grid-cols-[10rem_1fr] gap-y-2 bg-mist p-5">{[['Payments', MODE[stripeMode()]], ['Email', emailConfigured() ? 'Connected' : 'Not connected'], ['Image uploads', process.env.BLOB_READ_WRITE_TOKEN ? 'Connected' : 'Not connected']].map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <ActionForm action={saveSettings} submit="Save settings" className="space-y-5">
        <Field name="announcement" label="Announcement bar" value={s?.announcement} hint="Leave empty to hide it." />
        <h2 className="pt-4 text-xl">Business details</h2><p className="text-moss">These appear in the footer and policies. Enter them exactly as registered.</p>
        <Field name="legalName" label="Legal name" value={s?.legalName} /><Field name="companyNumber" label="Company number" value={s?.companyNumber} /><Field name="vatNumber" label="VAT number" value={s?.vatNumber} /><Field name="address" label="Business address" value={s?.address} area={4} /><Field name="supportEmail" label="Support email" type="email" value={s?.supportEmail} /><Field name="supportPhone" label="Support phone" value={s?.supportPhone} />
        <h2 className="pt-4 text-xl">Returns</h2><Field name="returnDays" label="Days to cancel after delivery" type="number" min={14} value={s?.returnDays ?? 14} hint="UK law sets a minimum of 14." /><Field name="returnPostage" label="Return postage and address" value={s?.returnPostage} area={3} hint="Shown word for word in your returns policy." />
        <Check name="legalReviewed" label="I have read and approved every policy page. This removes the draft notice and lets search engines list them." checked={s?.legalReviewed} />
      </ActionForm>
      <h2 className="mt-12 mb-4 text-xl">Redirects</h2><table className="table"><tbody>{redirects.map((r) => <tr key={r.id}><td>{r.from}</td><td>{r.to}</td><td><div className="-mt-5"><ActionForm action={saveRedirect} submit="Delete" buttonClass="link"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="intent" value="delete" /></ActionForm></div></td></tr>)}</tbody></table>
      <ActionForm action={saveRedirect} submit="Add redirect" resetOnSuccess className="mt-6"><div className="grid gap-4 md:grid-cols-2"><Field name="from" label="Old path" placeholder="/old-page" required /><Field name="to" label="New path" placeholder="/shop" required /></div></ActionForm>
    </div>
  );
}
