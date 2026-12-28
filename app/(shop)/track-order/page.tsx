import type { Metadata } from 'next';
import { trackOrder } from '@/actions/shop';
import { ActionForm } from '@/components/action-form';
import { PageTitle } from '@/components/shop';

export const metadata: Metadata = { title: 'Track an order', description: 'Check the progress of a Tavirae order with your order number and email address.', alternates: { canonical: '/track-order' } };

export default function Track() {
  return <><PageTitle title="Track an order">Both details are in your confirmation email.</PageTitle><div className="wrap pb-24"><ActionForm action={trackOrder} submit="Find order" className="max-w-md space-y-5">
    <div><label className="label" htmlFor="number">Order number</label><input id="number" name="number" required className="field uppercase" placeholder="TV…" /></div>
    <div><label className="label" htmlFor="email">Email address</label><input id="email" name="email" type="email" required autoComplete="email" className="field" /></div>
  </ActionForm></div></>;
}
