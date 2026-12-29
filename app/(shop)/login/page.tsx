import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-forms';
import { PageTitle } from '@/components/shop';
import { getUser } from '@/lib/session';
import { safePath } from '@/lib/site';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safePath(sp.next);
  if (await getUser()) redirect(next);
  return <><PageTitle title="Sign in">{sp.reset ? 'Your password has been changed. Sign in with the new one.' : null}</PageTitle><div className="wrap pb-24"><AuthForm mode="login" next={next} /></div></>;
}
