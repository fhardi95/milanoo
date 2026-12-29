import type { Metadata } from 'next';
import { Grid, Nothing, PageTitle } from '@/components/shop';
import { getProducts } from '@/lib/catalog';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Wishlist', robots: { index: false } };

export default async function Wishlist() {
  const user = await requireUser('/wishlist');
  const [saved, products] = await Promise.all([db.wishlistItem.findMany({ where: { wishlist: { userId: user.id } }, orderBy: { createdAt: 'desc' } }), getProducts()]);
  const items = saved.flatMap((s) => products.find((p) => p.id === s.productId) ?? []);
  return <><PageTitle title="Wishlist" /><div className="wrap pb-24">{items.length ? <><h2 className="sr-only">Saved pieces</h2><Grid items={items} /></> : <Nothing title="Nothing saved yet">Tap the heart on any piece to keep it here.</Nothing>}</div></>;
}
