import type { Metadata } from 'next';
import Link from 'next/link';
import { ReleaseOrder } from '@/components/checkout-return';
import { PageTitle } from '@/components/shop';

export const metadata: Metadata = { title: 'Payment cancelled', robots: { index: false }, referrer: 'no-referrer' };

export default async function Cancelled({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const token = (await searchParams).order;
  return <><PageTitle title="Payment cancelled">You haven&apos;t been charged, and your bag is just as you left it.</PageTitle><div className="wrap flex flex-wrap gap-4 pb-24"><Link href="/checkout" className="btn">Return to checkout</Link><Link href="/cart" className="btn btn-line">Edit your bag</Link></div>{typeof token === 'string' && <ReleaseOrder token={token} />}</>;
}
