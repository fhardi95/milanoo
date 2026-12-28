import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckoutView } from '@/components/bag-view';
import { PageTitle } from '@/components/shop';
import { getUser } from '@/lib/session';
import { stripeMode } from '@/lib/stripe';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

export default async function CheckoutPage() {
  const user = await getUser();
  const mode = stripeMode();
  return (
    <>
      <PageTitle title="Checkout">{user ? `Signed in as ${user.email}.` : <>Check out as a guest, or <Link className="link" href="/login?next=/checkout">sign in</Link>.</>}</PageTitle>
      <div className="wrap pb-24">
        {mode === 'test' && <p className="mb-8 bg-mist p-4">Test mode: no real payment will be taken.</p>}
        <CheckoutView email={user?.email ?? ''} paymentsReady={mode === 'test' || mode === 'live'} />
      </div>
    </>
  );
}
