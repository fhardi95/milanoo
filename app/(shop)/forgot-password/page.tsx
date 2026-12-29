import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-forms';
import { PageTitle } from '@/components/shop';
import { getUser } from '@/lib/session';
import { safePath } from '@/lib/site';

export const metadata: Metadata = { title: 'Forgotten password', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safePath(sp.next);
  if (await getUser()) redirect(next);
  return <><PageTitle title="Forgotten password">Enter your email and we&apos;ll send a link to choose a new one.</PageTitle><div className="wrap pb-24"><AuthForm mode="forgot" next={next} /></div></>;
}
