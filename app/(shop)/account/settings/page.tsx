import Link from 'next/link';
import { AuthForm } from '@/components/auth-forms';
import { requireUser } from '@/lib/session';

export default async function Settings() {
  const user = await requireUser('/account/settings');
  return <><h1 className="mb-8 text-4xl">Settings</h1><h2 className="mb-1 text-2xl">Profile</h2><p className="mb-5 text-moss">{user.email}</p><AuthForm mode="profile" name={user.name} /><h2 className="mt-12 mb-5 text-2xl">Password</h2><AuthForm mode="password" /><h2 className="mt-12 mb-2 text-2xl">Your data</h2><p className="max-w-[60ch] text-moss">To get a copy of your data or close your account, <Link className="link text-ink" href="/contact">contact us</Link>.</p></>;
}
