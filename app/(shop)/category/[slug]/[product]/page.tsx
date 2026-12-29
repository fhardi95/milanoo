import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getCategories } from '@/lib/catalog';
import { db } from '@/lib/db';
import { findRedirect } from '@/lib/redirects';

/** Product URLs from the previous affiliate site: /category/<category>/<title>-<feed id>. */
export default async function LegacyProduct({ params }: { params: Promise<{ slug: string; product: string }> }) {
  const { slug, product } = await params;
  const id = product.match(/-(\d+)$/)?.[1];
  if (!id) notFound();
  const now = await db.product.findFirst({ where: { legacyId: id, status: 'ACTIVE' }, select: { slug: true } });
  if (now) permanentRedirect(`/products/${now.slug}`);
  // Temporary, because the same piece may be published later.
  if ((await getCategories()).some((c) => c.slug === slug)) redirect(`/category/${slug}`);
  redirect((await findRedirect(`/category/${slug}`)) ?? '/shop');
}
