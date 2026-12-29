import type { Metadata } from 'next';
import Link from 'next/link';
import { SignOut } from '@/components/auth-forms';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="wrap grid gap-10 pt-10 pb-24 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="Account" className="flex h-fit flex-wrap gap-x-6 gap-y-3 border-b border-line pb-5 lg:flex-col lg:border-0">
        {[['/account', 'Overview'], ['/account/orders', 'Orders'], ['/account/addresses', 'Addresses'], ['/account/settings', 'Settings'], ['/wishlist', 'Wishlist'], ...(user.role === 'ADMIN' ? [['/admin', 'Admin']] : [])].map(([h, l]) => <Link key={h} href={h} className="hover:underline">{l}</Link>)}
        <span><SignOut /></span>
      </nav>
      <div>{children}</div>
    </div>
  );
}
