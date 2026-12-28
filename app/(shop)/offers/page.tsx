import { Breadcrumbs, Listing, PageTitle, listingMeta } from '@/components/shop';
import { getCategories, getProducts, type ListParams } from '@/lib/catalog';

type Props = { searchParams: Promise<ListParams> };
const DESCRIPTION = 'Pieces currently reduced from their usual Tavirae price.';

export const generateMetadata = async ({ searchParams }: Props) => listingMeta('/offers', await searchParams, 'Offers', DESCRIPTION);

export default async function Page({ searchParams }: Props) {
  const [params, all, categories] = await Promise.all([searchParams, getProducts(), getCategories()]);
  const products = all.filter((p) => p.salePrice !== null);
  return (<><Breadcrumbs trail={[{ name: 'Offers', href: '/offers' }]} /><PageTitle title="Offers">{DESCRIPTION}</PageTitle><Listing products={products} params={params} path="/offers" showCategory={categories} emptyTitle="Nothing is reduced right now" emptyText="We only mark a price down from what we actually charged before." /></>);
}
