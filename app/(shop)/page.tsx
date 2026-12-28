import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Grid, JsonLd } from '@/components/shop';
import { getCategories, getProducts } from '@/lib/catalog';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

export const metadata: Metadata = { title: { absolute: 'Tavirae: coats, occasion dresses and boots' }, description: SITE_DESCRIPTION, alternates: { canonical: '/' }, openGraph: { url: '/' } };

export default async function Home() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const lead = products.find((p) => p.featured && p.images.length) ?? products.find((p) => p.images.length);
  const second = products.find((p) => p.featured && p !== lead && p.category.slug !== lead?.category.slug && p.images.length);
  const tiles = categories.map((c) => ({ ...c, pieces: products.filter((p) => p.category.slug === c.slug) })).filter((c) => c.pieces.length > 0);
  return (
    <>
      <section className="on-dark bg-bottle text-white">
        <div className={`mx-auto grid max-w-[100rem] ${lead ? 'lg:grid-cols-[1.05fr_1fr]' : ''}`}>
          <div className="flex flex-col justify-end px-5 pt-16 pb-12 md:px-10 lg:px-16 lg:pb-20">
            <h1 className="text-[clamp(3rem,8vw,7rem)] leading-[0.98]">Dress for the entrance</h1>
            <p className="mt-6 max-w-[42ch] text-lg text-white/90">Coats that reach the floor, skirts cut to turn, and boots with something to say. Fifty pieces at most, chosen for occasions.</p>
            <div className="mt-9 flex flex-wrap gap-4"><Link href="/shop" className="btn btn-light">Shop all pieces</Link><Link href="/new-arrivals" className="btn border-white hover:bg-white hover:text-bottle">New in</Link></div>
          </div>
          {lead && (
            <Link href={`/products/${lead.slug}`} className="group relative block aspect-4/5 lg:aspect-auto lg:min-h-[42rem]">
              <Image src={lead.images[0].url} alt={lead.images[0].alt} fill preload sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-top" />
              <span className="absolute right-0 bottom-0 bg-white px-5 py-3 text-ink group-hover:underline">{lead.name}</span>
            </Link>
          )}
        </div>
      </section>

      {products.length === 0 && (
        <section className="wrap py-20"><h2 className="text-3xl">The first pieces are on their way</h2><p className="mt-3 max-w-[55ch] text-moss">We&apos;re confirming every item before it goes on sale. In the meantime, our size guide will help you take your measurements.</p><Link href="/size-guide" className="btn mt-7">Read the size guide</Link></section>
      )}

      {tiles.length > 0 && (
        <section className="wrap py-16 md:py-24">
          <h2 className="mb-8 text-3xl md:text-4xl">Choose your part</h2>
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-5">
            {tiles.map((c, i) => (
              <Link key={c.id} href={`/category/${c.slug}`} className={`group ${i === 0 ? 'col-span-2 lg:col-span-1' : ''}`}>
                <div className={`relative overflow-hidden bg-mist ${i === 0 ? 'aspect-4/3 lg:aspect-2/3' : 'aspect-2/3'}`}>{c.pieces[0].images[0] && <Image src={(c.pieces[1] ?? c.pieces[0]).images[0]?.url ?? c.pieces[0].images[0].url} alt="" fill sizes="(min-width:1024px) 20vw, 50vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />}</div>
                <h3 className="mt-3 text-xl group-hover:underline group-hover:underline-offset-4">{c.name}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="wrap pb-16 md:pb-24">
          <div className="mb-8 flex items-baseline justify-between gap-4"><h2 className="text-3xl md:text-4xl">New in</h2><Link href="/new-arrivals" className="link">See all new pieces</Link></div>
          <Grid items={products.slice(0, 8)} />
        </section>
      )}

      {second && (
        <section className="bg-mist"><div className="wrap grid items-center gap-10 px-0! md:grid-cols-2">
          <div className="relative aspect-4/5"><Image src={second.images[0].url} alt={second.images[0].alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover object-top" /></div>
          <div className="px-5 pb-14 md:px-10 md:py-14"><h2 className="text-3xl md:text-5xl">{second.name}</h2><p className="mt-4 mb-8 max-w-[45ch] text-lg text-moss">{second.shortDescription}</p><Link href={`/products/${second.slug}`} className="btn">See the piece</Link></div>
        </div></section>
      )}

      <section className="wrap py-16 md:py-20">
        <h2 className="sr-only">Shopping with us</h2>
        <dl className="grid gap-8 md:grid-cols-3">
          {[['Pay securely', 'Card, Apple Pay and Google Pay through Stripe. We never see your card number.', '/payment-information', 'How payment works'], ['Change your mind', 'UK shoppers have a legal right to cancel most online orders.', '/returns', 'Read about returns'], ['Get the right size', 'Measure once and keep the numbers. It takes about five minutes.', '/size-guide', 'Use the size guide']].map(([t, d, href, a]) => (
            <div key={t} className="border-t border-ink/60 pt-5"><dt className="font-display text-xl">{t}</dt><dd className="mt-2 text-moss">{d} <Link href={href} className="link text-ink">{a}</Link></dd></div>
          ))}
        </dl>
      </section>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL }} />
    </>
  );
}
