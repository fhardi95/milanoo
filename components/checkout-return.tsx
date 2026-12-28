'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { cancelCheckout } from '@/actions/shop';
import { bag } from './bag';

const forget = () => { try { sessionStorage.removeItem('tavirae_checkout'); } catch { /* Not essential. */ } };

/** Runs once after a confirmed payment: empties the bag, then moves on to the order page. */
export function PaidRedirect({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => { bag.clear(); forget(); router.replace(href); }, [href, router]);
  return null;
}

export function KeepChecking() {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => router.refresh(), 4000); return () => clearInterval(t); }, [router]);
  return null;
}

export function ReleaseOrder({ token }: { token: string }) {
  useEffect(() => { forget(); void cancelCheckout(token); }, [token]);
  return null;
}
