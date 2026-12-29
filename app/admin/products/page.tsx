import Link from 'next/link';
import { Head } from '@/components/admin-ui';
import { db } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { requireAdmin } from '@/lib/session';
import { MAX_ACTIVE_PRODUCTS } from '@/lib/site';

const LABEL = { ACTIVE: 'Active', DRAFT: 'Draft', ARCHIVED: 'Archived' };

export default async function Products({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status } = await searchParams;
  const filter = status && status in LABEL ? (status as keyof typeof LABEL) : undefined;
  const [products, active] = await Promise.all([
    db.product.findMany({ where: { status: filter }, orderBy: [{ category: { position: 'asc' } }, { name: 'asc' }], include: { category: true, images: { orderBy: { position: 'asc' }, take: 1 }, variants: { include: { inventory: true } } }, take: 300 }),
    db.product.count({ where: { status: 'ACTIVE' } }),
  ]);
  return (
    <>
      <Head title="Products" action={{ href: '/admin/products/new', label: 'Add product' }} />
      <div className="mb-5 flex flex-wrap gap-5"><p>{active} of {MAX_ACTIVE_PRODUCTS} active</p>{[['', 'All'], ...Object.entries(LABEL)].map(([v, l]) => <Link key={v} href={v ? `/admin/products?status=${v}` : '/admin/products'} aria-current={(filter ?? '') === v ? 'page' : undefined} className="link aria-[current=page]:font-medium aria-[current=page]:decoration-bottle">{l}</Link>)}</div>
      <div className="overflow-x-auto"><table className="table"><thead><tr><th /><th>Product</th><th>Category</th><th>Status</th><th>Supply</th><th>Price</th><th>Margin</th><th>Stock</th></tr></thead><tbody>{products.map((p) => {
        const sell = p.salePrice ?? p.price;
        return <tr key={p.id}><td className="w-14">{p.images[0] &&
          /* eslint-disable-next-line @next/next/no-img-element -- small admin preview */
          <img src={p.images[0].url} alt="" width={42} height={56} loading="lazy" className="h-14 w-10.5 object-cover" />}</td><td><Link className="link font-medium" href={`/admin/products/${p.id}`}>{p.name}</Link></td><td>{p.category.name}</td><td>{LABEL[p.status]}</td><td>{p.supplyConfirmed ? 'Confirmed' : 'Not confirmed'}</td><td className="tabular-nums">{formatMoney(sell)}</td><td className="tabular-nums">{p.costPrice === null ? 'No cost set' : `${Math.round(((sell - p.costPrice) / sell) * 100)}%`}</td><td>{p.variants.reduce((n, v) => n + (v.inventory?.quantity ?? 0), 0)}</td></tr>;
      })}</tbody></table></div>
    </>
  );
}
