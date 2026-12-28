import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/auth-forms';
import { PageTitle } from '@/components/shop';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false }, referrer: 'no-referrer' };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  if (!token || error) return <><PageTitle title="This link has expired">Reset links work once, for one hour.</PageTitle><div className="wrap pb-24"><Link className="btn" href="/forgot-password">Send a new link</Link></div></>;
  return <><PageTitle title="Choose a new password" /><div className="wrap pb-24"><AuthForm mode="reset" token={token} /></div></>;
}
