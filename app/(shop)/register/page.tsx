import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-forms';
import { PageTitle } from '@/components/shop';
import { getUser } from '@/lib/session';
import { safePath } from '@/lib/site';

export const metadata: Metadata = { title: 'Create an account', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safePath(sp.next);
  if (await getUser()) redirect(next);
  return <><PageTitle title="Create an account">See past orders, save addresses and keep a wishlist.</PageTitle><div className="wrap pb-24"><AuthForm mode="register" next={next} /></div></>;
}
