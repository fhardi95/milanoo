import type { Metadata } from 'next';
import { sendContact } from '@/actions/shop';
import { ActionForm } from '@/components/action-form';
import { PageTitle } from '@/components/shop';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Contact us', description: 'Send Tavirae a message about an order, sizing or anything else.', alternates: { canonical: '/contact' } };

export default async function Contact() {
  const s = await getSettings();
  return (
    <>
      <PageTitle title="Contact us">If it&apos;s about an order, include the order number.</PageTitle>
      <div className="wrap grid gap-12 pb-24 lg:grid-cols-[1fr_20rem]">
        <ActionForm action={sendContact} submit="Send message" resetOnSuccess className="max-w-xl space-y-5">
          <div className="grid gap-5 sm:grid-cols-2"><div><label className="label" htmlFor="name">Name</label><input id="name" name="name" className="field" required autoComplete="name" /></div><div><label className="label" htmlFor="email">Email address</label><input id="email" name="email" type="email" className="field" required autoComplete="email" /></div></div>
          <div><label className="label" htmlFor="subject">Subject</label><input id="subject" name="subject" className="field" required maxLength={150} /></div>
          <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" rows={7} className="field" required minLength={10} maxLength={5000} /></div>
          <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        </ActionForm>
        {(s.supportEmail || s.supportPhone || s.address) && <aside className="h-fit space-y-3 bg-mist p-6">{s.supportEmail && <p><a className="link" href={`mailto:${s.supportEmail}`}>{s.supportEmail}</a></p>}{s.supportPhone && <p>{s.supportPhone}</p>}{s.address && <p className="whitespace-pre-line">{s.address}</p>}</aside>}
      </div>
    </>
  );
}
