import { Search, User } from 'lucide-react';
import Link from 'next/link';
import { BagLink } from '@/components/bag';
import { ConsentGate } from '@/components/consent';
import { MobileMenu } from '@/components/mobile-menu';
import { JsonLd } from '@/components/shop';
import { getCategories } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { SITE_NAME, SITE_URL } from '@/lib/site';

// Rendered per request from cached queries, so builds never need a database.
export const dynamic = 'force-dynamic';

const HELP = [['/support', 'Customer support'], ['/shipping', 'Shipping and delivery'], ['/returns', 'Returns and refunds'], ['/size-guide', 'Size guide'], ['/payment-information', 'Payment'], ['/track-order', 'Track an order'], ['/faq', 'FAQ']];
const COMPANY = [['/about', 'About us'], ['/contact', 'Contact us'], ['/blog', 'Journal'], ['/accessibility', 'Accessibility']];
const LEGAL = [['/terms', 'Terms and conditions'], ['/terms-of-sale', 'Terms of sale'], ['/privacy-policy', 'Privacy policy'], ['/cookie-policy', 'Cookie policy'], ['/refund-policy', 'Refund policy'], ['/shipping-policy', 'Shipping policy'], ['/cookie-preferences', 'Cookie preferences']];

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings] = await Promise.all([getCategories(), getSettings()]);
  const nav = [{ href: '/new-arrivals', label: 'New in' }, ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })), { href: '/offers', label: 'Offers' }];
  const column = (title: string, links: string[][]) => (
    <div><h2 className="mb-4 text-lg">{title}</h2><ul className="space-y-2.5 text-white/85">{links.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-white hover:underline">{label}</Link></li>)}</ul></div>
  );
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      {settings.announcement && <p className="bg-bottle px-5 py-2 text-center text-sm text-white">{settings.announcement}</p>}
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="wrap flex h-18 items-center gap-6">
          <MobileMenu links={[{ href: '/shop', label: 'All pieces' }, ...nav, { href: '/best-sellers', label: 'Best sellers' }, { href: '/wishlist', label: 'Wishlist' }, { href: '/account', label: 'Account' }]} />
          <Link href="/" className="font-display text-2xl tracking-[0.22em] md:text-[1.7rem]" aria-label="Tavirae home">TAVIRAE</Link>
          <nav aria-label="Shop" className="ml-6 hidden gap-7 text-[0.95rem] lg:flex">{nav.map((l) => <Link key={l.href} href={l.href} className="py-3 underline-offset-8 hover:underline">{l.label}</Link>)}</nav>
          <div className="ml-auto flex">
            <Link href="/search" aria-label="Search" className="hidden size-11 place-items-center md:grid"><Search size={21} strokeWidth={1.5} /></Link>
            <Link href="/account" aria-label="Account" className="grid size-11 place-items-center"><User size={21} strokeWidth={1.5} /></Link>
            <BagLink />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none">{children}</main>
      <footer className="on-dark bg-bottle text-white">
        <div className="wrap grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div><p className="font-display text-2xl tracking-[0.22em]">TAVIRAE</p><p className="mt-4 max-w-[30ch] text-white/85">A small wardrobe for occasions. Never more than fifty pieces at a time.</p></div>
          {column('Shop', [['/shop', 'All pieces'], ['/best-sellers', 'Best sellers'], ...categories.map((c) => [`/category/${c.slug}`, c.name])])}
          {column('Help', HELP)}
          {column('Tavirae', COMPANY)}
          {column('Legal', LEGAL)}
        </div>
        <div className="wrap border-t border-white/20 py-6 text-sm text-white/85">
          <p>© {new Date().getFullYear()} {settings.legalName || SITE_NAME}{settings.companyNumber && `. Company number ${settings.companyNumber}`}{settings.vatNumber && `. VAT ${settings.vatNumber}`}</p>
        </div>
      </footer>
      <ConsentGate gaId={process.env.NEXT_PUBLIC_GA_ID} pixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon.svg`, ...(settings.legalName && { legalName: settings.legalName }), ...(settings.supportEmail && { email: settings.supportEmail }) }} />
    </>
  );
}
