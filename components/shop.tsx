import Image from 'next/image';
import Link from 'next/link';
import { facets, filterProducts, SORTS, unitPrice, type ListParams, type StoreProduct } from '@/lib/catalog';
import { formatMoney } from '@/lib/money';
import { SITE_URL } from '@/lib/site';

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function Price({ p, className = '' }: { p: { price: number; salePrice: number | null }; className?: string }) {
  if (p.salePrice === null) return <p className={`tabular-nums ${className}`}>{formatMoney(p.price)}</p>;
  return <p className={`tabular-nums ${className}`}><span className="sr-only">Now </span><span className="text-oxblood">{formatMoney(p.salePrice)}</span> <s className="text-moss"><span className="sr-only">was </span>{formatMoney(p.price)}</s></p>;
}

export function ProductCard({ p, eager }: { p: StoreProduct; eager?: boolean }) {
  const [a, b] = p.images;
  return (
    <article className="group relative">
      <div className="relative aspect-3/4 overflow-hidden bg-mist">
        {a && <Image src={a.url} alt={a.alt} fill loading={eager ? 'eager' : 'lazy'} sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />}
        {b && <Image src={b.url} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
        {p.stock === 0 && <span className="absolute bottom-0 left-0 bg-white px-3 py-1.5 text-sm">Sold out</span>}
      </div>
      <h3 className="mt-3 text-lg leading-snug"><Link href={`/products/${p.slug}`} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{p.name}</Link></h3>
      <Price p={p} className="mt-0.5" />
    </article>
  );
}

export const Grid = ({ items }: { items: StoreProduct[] }) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < 4} />)}</div>
);

export function Breadcrumbs({ trail }: { trail: { name: string; href: string }[] }) {
  const all = [{ name: 'Home', href: '/' }, ...trail];
  return (
    <>
      <nav aria-label="Breadcrumb" className="wrap pt-6 text-sm text-moss"><ol className="flex flex-wrap gap-x-2">
        {all.map((t, i) => <li key={t.href} className="flex gap-2">{i > 0 && <span aria-hidden>/</span>}{i === all.length - 1 ? <span aria-current="page" className="text-ink">{t.name}</span> : <Link href={t.href} className="hover:underline">{t.name}</Link>}</li>)}
      </ol></nav>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: all.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: `${SITE_URL}${t.href}` })) }} />
    </>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return <header className="wrap pt-6 pb-8 md:pt-8 md:pb-10"><h1 className="text-4xl md:text-5xl">{title}</h1>{children && <div className="mt-3 max-w-[60ch] text-lg text-moss">{children}</div>}</header>;
}

export function Nothing({ title, children, href = '/shop', action = 'Browse the shop' }: { title: string; children: React.ReactNode; href?: string; action?: string }) {
  return <div className="border-y border-line py-16"><p className="font-display text-2xl md:text-3xl">{title}</p><p className="mt-2 mb-7 max-w-[55ch] text-moss">{children}</p><Link href={href} className="btn">{action}</Link></div>;
}

/** Filterable, paginated listing. Filters are a plain GET form, so they work without JavaScript. */
export function Listing({ products, params, path, emptyTitle = 'Nothing here just yet', emptyText = 'New pieces are added as they are ready.', showCategory }: {
  products: StoreProduct[]; params: ListParams; path: string; emptyTitle?: string; emptyText?: string; showCategory?: { name: string; slug: string }[];
}) {
  const result = filterProducts(products, params);
  const { sizes, colours } = facets(products);
  const val = (k: string) => (typeof params[k] === 'string' ? (params[k] as string) : '');
  const pageHref = (n: number) => {
    const sp = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== '' && e[0] !== 'page'));
    if (n > 1) sp.set('page', String(n));
    return sp.size ? `${path}?${sp}` : path;
  };
  if (products.length === 0) return <div className="wrap pb-24"><Nothing title={emptyTitle} href={path === '/shop' ? '/contact' : '/shop'} action={path === '/shop' ? 'Contact us' : 'Browse the shop'}>{emptyText}</Nothing></div>;
  const pick = (name: string, label: string, options: [string, string][], any = 'All') => (
    <label className="block"><span className="label">{label}</span><select name={name} defaultValue={val(name)} className="field"><option value="">{any}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  );
  return (
    <div className="wrap pb-24">
      <details className="mb-8 border-y border-line" open={result.filtered && !val('q')}>
        <summary className="flex justify-between py-4 font-medium"><span>Filter and sort</span><span className="font-normal text-moss">{result.total} {result.total === 1 ? 'piece' : 'pieces'}</span></summary>
        <form action={path} key={JSON.stringify(params)} className="grid grid-cols-2 items-end gap-4 pt-2 pb-6 md:grid-cols-4 lg:grid-cols-8">
          {val('q') && <input type="hidden" name="q" value={val('q')} />}
          {showCategory && pick('category', 'Category', showCategory.map((c) => [c.slug, c.name]))}
          {colours.length > 0 && pick('colour', 'Colour', colours.map((c) => [c, c]))}
          {sizes.length > 0 && pick('size', 'Size', sizes.map((c) => [c, c]))}
          <label><span className="label">Min £</span><input name="min" inputMode="decimal" className="field" defaultValue={val('min')} /></label>
          <label><span className="label">Max £</span><input name="max" inputMode="decimal" className="field" defaultValue={val('max')} /></label>
          {pick('sort', 'Sort by', Object.entries(SORTS), 'Featured')}
          <label className="flex min-h-12 items-center gap-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={val('stock') === '1'} className="size-4 accent-bottle" />In stock only</label>
          <div className="flex items-center gap-4"><button className="btn px-5">Apply</button>{result.filtered && <Link href={val('q') ? `${path}?q=${encodeURIComponent(val('q'))}` : path} className="link text-sm">Clear</Link>}</div>
        </form>
      </details>
      <h2 className="sr-only">Pieces</h2>
      {result.items.length ? <Grid items={result.items} /> : <Nothing title="No pieces match" href={path === '/search' ? '/shop' : path} action={path === '/search' ? 'Browse the shop' : 'Clear filters'}>Try a broader word, or remove a filter.</Nothing>}
      {result.pages > 1 && (
        <nav aria-label="Pages" className="mt-14 flex justify-center gap-2">
          {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => <Link key={n} href={pageHref(n)} aria-current={n === result.page ? 'page' : undefined} aria-label={`Page ${n}`} className="grid size-11 place-items-center border border-line hover:border-bottle aria-[current=page]:bg-bottle aria-[current=page]:text-white">{n}</Link>)}
        </nav>
      )}
    </div>
  );
}

/** Canonical and robots rules for listing pages: plain pages index, filtered views do not. */
export function listingMeta(path: string, params: ListParams, title: string, description: string) {
  const page = /^\d+$/.test(String(params.page ?? '')) ? Number(params.page) : 1;
  const filtered = Object.keys(params).some((k) => ['q', 'size', 'colour', 'category', 'min', 'max', 'sort', 'stock'].includes(k));
  const canonical = page > 1 ? `${path}?page=${page}` : path;
  return { title: page > 1 ? `${title}, page ${page}` : title, description, alternates: { canonical }, openGraph: { title, description, url: canonical }, ...(filtered ? { robots: { index: false, follow: true } } : {}) };
}

export const byBestSelling = (ps: StoreProduct[]) => ps.filter((p) => p.sold > 0).toSorted((a, b) => b.sold - a.sold);
export const offerPrice = (p: StoreProduct) => (unitPrice(p) / 100).toFixed(2);
