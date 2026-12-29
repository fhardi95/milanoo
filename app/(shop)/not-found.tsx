import Link from 'next/link';
import { PageTitle } from '@/components/shop';

export default function NotFound() {
  return <><PageTitle title="We can't find that page">It may have moved, or the piece may no longer be sold.</PageTitle><div className="wrap flex flex-wrap gap-4 pb-24"><Link href="/shop" className="btn">Browse the shop</Link><Link href="/search" className="btn btn-line">Search</Link></div></>;
}
