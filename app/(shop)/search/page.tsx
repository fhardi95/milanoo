import type { Metadata } from 'next';
import { Listing, PageTitle } from '@/components/shop';
import { getCategories, getProducts, type ListParams } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Search', robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const [params, products, categories] = await Promise.all([searchParams, getProducts(), getCategories()]);
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : '';
  return (
    <>
      <PageTitle title={q ? `Results for “${q}”` : 'Search'} />
      <div className="wrap mb-10"><form action="/search" role="search" className="flex max-w-2xl gap-3"><input name="q" type="search" defaultValue={q} aria-label="Search the shop" placeholder="Try “green coat”" className="field" /><button className="btn">Search</button></form></div>
      <Listing products={products} params={params} path="/search" showCategory={categories} />
    </>
  );
}
