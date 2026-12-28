import { notFound, permanentRedirect } from 'next/navigation';
import { Breadcrumbs, Listing, listingMeta, PageTitle } from '@/components/shop';
import { getCategories, getProducts, type ListParams } from '@/lib/catalog';
import { findRedirect } from '@/lib/redirects';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<ListParams> };
const find = async (slug: string) => (await getCategories()).find((c) => c.slug === slug);

export async function generateMetadata({ params, searchParams }: Props) {
  const c = await find((await params).slug);
  return c ? listingMeta(`/category/${c.slug}`, await searchParams, c.seoTitle || c.name, c.seoDescription || c.description) : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const c = await find(slug);
  if (!c) {
    const to = await findRedirect(`/category/${slug}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const products = (await getProducts()).filter((p) => p.category.slug === c.slug);
  return (<><Breadcrumbs trail={[{ name: c.name, href: `/category/${c.slug}` }]} /><PageTitle title={c.name}>{c.description}</PageTitle><Listing products={products} params={await searchParams} path={`/category/${c.slug}`} /></>);
}
