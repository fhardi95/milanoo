import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import Markdown from 'react-markdown';
import { formatDate } from '@/components/order-detail';
import { Breadcrumbs, JsonLd } from '@/components/shop';
import { db } from '@/lib/db';
import { SITE_NAME, SITE_URL } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };
const find = cache((slug: string) => db.blogPost.findFirst({ where: { slug, published: true } }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  if (!p) return {};
  const title = p.seoTitle || p.title, description = p.seoDescription || p.excerpt;
  return { title, description, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: 'article', title, description, url: `/blog/${p.slug}`, images: p.coverUrl ? [p.coverUrl] : undefined, publishedTime: p.publishedAt?.toISOString() } };
}

export default async function Article({ params }: Props) {
  const p = await find((await params).slug);
  if (!p) notFound();
  return (
    <>
      <Breadcrumbs trail={[{ name: 'Journal', href: '/blog' }, { name: p.title, href: `/blog/${p.slug}` }]} />
      <article className="wrap pt-8 pb-24"><h1 className="max-w-[20ch] text-4xl md:text-6xl">{p.title}</h1><p className="mt-4 text-moss">{formatDate(p.publishedAt ?? p.createdAt)}</p>{p.coverUrl && <div className="relative mt-8 aspect-16/9 bg-mist"><Image src={p.coverUrl} alt="" fill sizes="100vw" className="object-cover object-top" /></div>}<div className="prose-doc mt-8"><Markdown>{p.body}</Markdown></div></article>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.excerpt, image: p.coverUrl || undefined, datePublished: p.publishedAt, dateModified: p.updatedAt, author: { '@type': 'Organization', name: SITE_NAME }, publisher: { '@type': 'Organization', name: SITE_NAME }, mainEntityOfPage: `${SITE_URL}/blog/${p.slug}` }} />
    </>
  );
}
