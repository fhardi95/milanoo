import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { formatDate } from '@/components/order-detail';
import { Breadcrumbs, Nothing, PageTitle } from '@/components/shop';
import { db } from '@/lib/db';

export const metadata: Metadata = { title: 'Journal', description: 'Guides to fit, fabric and dressing for occasions from Tavirae.', alternates: { canonical: '/blog' } };

export default async function Blog() {
  const posts = await db.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: 'desc' }, take: 50 });
  return <><Breadcrumbs trail={[{ name: 'Journal', href: '/blog' }]} /><PageTitle title="Journal">Guides to fit, fabric and dressing for occasions.</PageTitle><div className="wrap pb-24">
    {posts.length === 0 && <Nothing title="The first articles are being written">Until then, the size guide is a good place to start.</Nothing>}
    <div className="grid gap-x-8 gap-y-12 md:grid-cols-2">{posts.map((p) => <article key={p.id} className="border-t border-ink/60 pt-5">{p.coverUrl && <div className="relative mb-5 aspect-3/2 bg-mist"><Image src={p.coverUrl} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover object-top" /></div>}<h2 className="text-2xl"><Link className="hover:underline" href={`/blog/${p.slug}`}>{p.title}</Link></h2><p className="mt-2 text-moss">{p.excerpt}</p><p className="mt-3 text-sm text-moss">{formatDate(p.publishedAt ?? p.createdAt)}</p></article>)}</div>
  </div></>;
}
