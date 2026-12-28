import type { Metadata } from 'next';
import { CartView } from '@/components/bag-view';
import { PageTitle } from '@/components/shop';

export const metadata: Metadata = { title: 'Your bag', robots: { index: false } };
export default function Cart() { return <><PageTitle title="Your bag" /><div className="wrap pb-24"><CartView /></div></>; }
