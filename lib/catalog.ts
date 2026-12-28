import 'server-only';
import { unstable_cache } from 'next/cache';
import { db } from './db';

export type StoreVariant = { id: string; sku: string; size: string; colour: string; stock: number };
export type StoreProduct = {
  id: string; name: string; slug: string; shortDescription: string; description: string;
  price: number; salePrice: number | null; featured: boolean; publishedAt: string; updatedAt: string;
  specifications: { name: string; value: string }[]; shippingInfo: string;
  seoTitle: string | null; seoDescription: string | null;
  category: { name: string; slug: string };
  images: { url: string; alt: string }[]; variants: StoreVariant[];
  relatedIds: string[]; stock: number; sold: number;
};

/**
 * Every active product. The catalogue is capped at 50, so one cached query
 * serves listing, filtering and search. Cost price and admin notes are never selected.
 */
export const getProducts = unstable_cache(
  async (): Promise<StoreProduct[]> => {
    const [rows, sales] = await Promise.all([
      db.product.findMany({
        where: { status: 'ACTIVE' },
        orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
        select: {
          id: true, name: true, slug: true, shortDescription: true, description: true, price: true, salePrice: true,
          featured: true, publishedAt: true, createdAt: true, updatedAt: true, specifications: true, shippingInfo: true,
          seoTitle: true, seoDescription: true,
          category: { select: { name: true, slug: true } },
          images: { select: { url: true, alt: true }, orderBy: { position: 'asc' } },
          variants: { select: { id: true, sku: true, size: true, colour: true, inventory: { select: { quantity: true } } }, orderBy: { position: 'asc' } },
          related: { select: { id: true } },
        },
      }),
      db.orderItem.groupBy({ by: ['productId'], where: { order: { paidAt: { not: null } } }, _sum: { quantity: true } }),
    ]);
    const sold = new Map(sales.map((s) => [s.productId, s._sum.quantity ?? 0]));
    return rows.map(({ related, variants, createdAt, publishedAt, updatedAt, specifications, ...p }) => {
      const v = variants.map(({ inventory, ...rest }) => ({ ...rest, stock: inventory?.quantity ?? 0 }));
      return {
        ...p,
        specifications: specifications as StoreProduct['specifications'],
        publishedAt: (publishedAt ?? createdAt).toISOString(),
        updatedAt: updatedAt.toISOString(),
        variants: v,
        stock: v.reduce((n, x) => n + x.stock, 0),
        relatedIds: related.map((r) => r.id),
        sold: sold.get(p.id) ?? 0,
      };
    });
  },
  ['products'],
  { tags: ['catalog'], revalidate: 60 },
);

export const getCategories = unstable_cache(
  () => db.category.findMany({ orderBy: { position: 'asc' } }),
  ['categories'],
  { tags: ['catalog'], revalidate: 300 },
);

export const unitPrice = (p: { price: number; salePrice: number | null }) => p.salePrice ?? p.price;

export type ListParams = Record<string, string | string[] | undefined>;
export const PAGE_SIZE = 12;
export const SORTS = { newest: 'Newest', 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low', name: 'Name' } as const;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export function filterProducts(products: StoreProduct[], params: ListParams) {
  const q = one(params.q).trim().slice(0, 80).toLowerCase();
  const size = one(params.size), colour = one(params.colour), category = one(params.category), sort = one(params.sort);
  const pounds = (s: string) => (/^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null);
  const min = pounds(one(params.min)), max = pounds(one(params.max));
  const inStock = one(params.stock) === '1';

  let items = products.filter((p) => {
    if (category && p.category.slug !== category) return false;
    if (size && !p.variants.some((v) => v.size === size && (!colour || v.colour === colour))) return false;
    if (colour && !p.variants.some((v) => v.colour === colour)) return false;
    if (min !== null && unitPrice(p) < min) return false;
    if (max !== null && unitPrice(p) > max) return false;
    if (inStock && p.stock === 0) return false;
    if (q) {
      const text = [p.name, p.shortDescription, p.description, p.category.name, ...p.variants.map((v) => `${v.colour} ${v.sku}`)].join(' ').toLowerCase();
      if (!q.split(/\s+/).every((w) => text.includes(w))) return false;
    }
    return true;
  });
  if (sort === 'price-asc') items = items.toSorted((a, b) => unitPrice(a) - unitPrice(b));
  else if (sort === 'price-desc') items = items.toSorted((a, b) => unitPrice(b) - unitPrice(a));
  else if (sort === 'name') items = items.toSorted((a, b) => a.name.localeCompare(b.name));
  else if (sort === 'newest') items = items.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(one(params.page))) || 1));
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: items.length, page, pages, filtered: Boolean(q || size || colour || category || inStock || min !== null || max !== null || sort) };
}

export function facets(products: StoreProduct[]) {
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return { sizes: uniq(products.flatMap((p) => p.variants.map((v) => v.size))), colours: uniq(products.flatMap((p) => p.variants.map((v) => v.colour))) };
}
