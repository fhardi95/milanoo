import type { MetadataRoute } from 'next';
import { getCategories, getProducts } from '@/lib/catalog';
import { db } from '@/lib/db';
import { DOCS } from '@/lib/docs';
import { getSettings } from '@/lib/settings';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, posts, settings] = await Promise.all([getProducts(), getCategories(), db.blogPost.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }), getSettings()]);
  // Only pages with something on them, and only pages we let search engines index.
  const live = categories.filter((c) => products.some((p) => p.category.slug === c.slug));
  return [
    { url: `${SITE_URL}/` },
    ...(products.length ? ['/shop', '/new-arrivals'] : []).map((p) => ({ url: `${SITE_URL}${p}` })),
    ...live.map((c) => ({ url: `${SITE_URL}/category/${c.slug}` })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: p.updatedAt, images: p.images.map((i) => i.url) })),
    ...(posts.length ? [{ url: `${SITE_URL}/blog` }] : []),
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.updatedAt })),
    ...Object.entries(DOCS).filter(([, d]) => !d.legal || settings.legalReviewed).map(([path]) => ({ url: `${SITE_URL}/${path}` })),
    { url: `${SITE_URL}/contact` },
  ];
}
