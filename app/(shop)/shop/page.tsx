import { Breadcrumbs, Listing, PageTitle, listingMeta } from '@/components/shop';
import { getCategories, getProducts, type ListParams } from '@/lib/catalog';

type Props = { searchParams: Promise<ListParams> };
const DESCRIPTION = 'Every coat, dress, wrap and boot we currently sell, in one place.';

export const generateMetadata = async ({ searchParams }: Props) => listingMeta('/shop', await searchParams, 'All pieces', DESCRIPTION);

export default async function Page({ searchParams }: Props) {
  const [params, all, categories] = await Promise.all([searchParams, getProducts(), getCategories()]);
  const products = all;
  return (<><Breadcrumbs trail={[{ name: 'All pieces', href: '/shop' }]} /><PageTitle title="All pieces">{DESCRIPTION}</PageTitle><Listing products={products} params={params} path="/shop" showCategory={categories} emptyTitle="The first pieces are on their way" emptyText="We are confirming every item before it goes on sale." /></>);
}
