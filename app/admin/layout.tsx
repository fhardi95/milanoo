import type { Metadata } from 'next';
import Link from 'next/link';
import { SignOut } from '@/components/auth-forms';
import { requireAdmin } from '@/lib/session';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s | Tavirae admin' }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const NAV = [['/admin', 'Dashboard'], ['/admin/orders', 'Orders'], ['/admin/products', 'Products'], ['/admin/categories', 'Categories'], ['/admin/customers', 'Customers'], ['/admin/messages', 'Messages'], ['/admin/discounts', 'Discounts'], ['/admin/shipping', 'Shipping'], ['/admin/blog', 'Journal'], ['/admin/settings', 'Settings']];

// This check covers navigation only. Every page and action also calls requireAdmin() itself.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[13rem_1fr]">
      <aside className="on-dark bg-bottle p-5 text-white"><Link href="/" className="font-display text-xl tracking-[0.2em]">TAVIRAE</Link>
        <nav aria-label="Admin" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 lg:flex-col lg:gap-y-3">{NAV.map(([h, l]) => <Link key={h} href={h} className="hover:underline">{l}</Link>)}<SignOut /></nav></aside>
      <main className="min-w-0 p-5 md:p-10">{children}</main>
    </div>
  );
}
