import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import Markdown from 'react-markdown';
import { BuyBox, Gallery } from '@/components/product-client';
import { Breadcrumbs, Grid, JsonLd, offerPrice, Price } from '@/components/shop';
import { getProducts } from '@/lib/catalog';
import { findRedirect } from '@/lib/redirects';
import { SITE_URL } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getProducts()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  if (!p) return {};
  const title = p.seoTitle || p.name, description = p.seoDescription || p.shortDescription, url = `/products/${p.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, images: p.images.slice(0, 1) }, twitter: { card: 'summary_large_image', title, description } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await find(slug);
  if (!p) {
    const to = await findRedirect(`/products/${slug}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const others = (await getProducts()).filter((x) => x.id !== p.id);
  const related = [...others.filter((x) => p.relatedIds.includes(x.id)), ...others.filter((x) => !p.relatedIds.includes(x.id) && x.category.slug === p.category.slug)].slice(0, 4);
  const section = (title: string, body: React.ReactNode, open = false) => <details open={open} className="border-b border-line"><summary className="py-4 font-medium">{title}</summary><div className="pb-6">{body}</div></details>;
  return (
    <>
      <Breadcrumbs trail={[{ name: p.category.name, href: `/category/${p.category.slug}` }, { name: p.name, href: `/products/${p.slug}` }]} />
      <div className="wrap grid gap-10 pt-6 pb-20 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <Gallery images={p.images} name={p.name} />
        <div className="lg:sticky lg:top-28 lg:h-fit">
          <h1 className="text-4xl leading-tight md:text-5xl">{p.name}</h1>
          <Price p={p} className="mt-3 text-xl" />
          <p className="mt-5 mb-8 max-w-[50ch] text-lg text-moss">{p.shortDescription}</p>
          <BuyBox productId={p.id} variants={p.variants} />
          <div className="mt-8 border-t border-line">
            {section('Description', <div className="prose-doc text-base! [&>*:first-child]:mt-0"><Markdown>{p.description}</Markdown></div>, true)}
            {p.specifications.length > 0 && section('Details', <dl className="grid grid-cols-[8rem_1fr] gap-y-2">{p.specifications.map((s) => <div key={s.name} className="contents"><dt className="text-moss">{s.name}</dt><dd>{s.value}</dd></div>)}</dl>)}
            {section('Delivery and returns', <p>{p.shippingInfo || 'Delivery options and prices are shown at checkout before you pay.'} See <Link className="link" href="/shipping">delivery</Link> and <Link className="link" href="/returns">returns</Link>.</p>)}
          </div>
        </div>
      </div>
      {related.length > 0 && <section className="wrap pb-24"><h2 className="mb-8 text-3xl">Wear it with, or instead</h2><Grid items={related} /></section>}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.shortDescription, image: p.images.map((i) => i.url), sku: p.variants[0]?.sku, category: p.category.name, offers: { '@type': 'Offer', url: `${SITE_URL}/products/${p.slug}`, priceCurrency: 'GBP', price: offerPrice(p), itemCondition: 'https://schema.org/NewCondition', availability: `https://schema.org/${p.stock > 0 ? 'InStock' : 'OutOfStock'}` } }} />
    </>
  );
}
