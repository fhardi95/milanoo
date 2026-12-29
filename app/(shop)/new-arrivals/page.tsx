import { Breadcrumbs, Listing, PageTitle, listingMeta } from '@/components/shop';
import { getCategories, getProducts, type ListParams } from '@/lib/catalog';

type Props = { searchParams: Promise<ListParams> };
const DESCRIPTION = 'The latest pieces to join the wardrobe, newest first.';

export const generateMetadata = async ({ searchParams }: Props) => listingMeta('/new-arrivals', await searchParams, 'New in', DESCRIPTION);

export default async function Page({ searchParams }: Props) {
  const [params, all, categories] = await Promise.all([searchParams, getProducts(), getCategories()]);
  const products = all.slice(0, 16);
  return (<><Breadcrumbs trail={[{ name: 'New in', href: '/new-arrivals' }]} /><PageTitle title="New in">{DESCRIPTION}</PageTitle><Listing products={products} params={params} path="/new-arrivals" showCategory={categories} /></>);
}
