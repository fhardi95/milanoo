import { Breadcrumbs, Listing, PageTitle, listingMeta, byBestSelling } from '@/components/shop';
import { getCategories, getProducts, type ListParams } from '@/lib/catalog';

type Props = { searchParams: Promise<ListParams> };
const DESCRIPTION = 'The pieces our customers have ordered most.';

export const generateMetadata = async ({ searchParams }: Props) => listingMeta('/best-sellers', await searchParams, 'Best sellers', DESCRIPTION);

export default async function Page({ searchParams }: Props) {
  const [params, all, categories] = await Promise.all([searchParams, getProducts(), getCategories()]);
  const products = byBestSelling(all);
  return (<><Breadcrumbs trail={[{ name: 'Best sellers', href: '/best-sellers' }]} /><PageTitle title="Best sellers">{DESCRIPTION}</PageTitle><Listing products={products} params={params} path="/best-sellers" showCategory={categories} emptyTitle="Too early to say" emptyText="This page ranks pieces by real orders, so it fills in once there are some." /></>);
}
