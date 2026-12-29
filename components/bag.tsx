'use client';

import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';

// The bag holds variant IDs and quantities only. Prices always come from the server.
export type BagLine = { variantId: string; quantity: number };
const KEY = 'tavirae_bag';
const EMPTY: BagLine[] = [];
let cache: BagLine[] | null = null;
const listeners = new Set<() => void>();

function read(): BagLine[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(raw) ? raw.filter((l) => typeof l?.variantId === 'string' && Number.isInteger(l.quantity) && l.quantity > 0 && l.quantity <= 10) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(lines: BagLine[]) {
  cache = lines;
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* Private mode: keep it in memory. */ }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { cache = null; listener(); } };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
}

/** `null` until the browser has loaded the saved bag. */
export const useBag = () => useSyncExternalStore<BagLine[] | null>(subscribe, read, () => null);

export const bag = {
  add(variantId: string, quantity: number, max: number) {
    const lines = read();
    const cap = Math.min(10, max);
    const has = lines.find((l) => l.variantId === variantId);
    write(has ? lines.map((l) => (l === has ? { ...l, quantity: Math.min(cap, l.quantity + quantity) } : l)) : [...lines, { variantId, quantity: Math.min(cap, quantity) }]);
  },
  set(variantId: string, quantity: number) { write(read().map((l) => (l.variantId === variantId ? { ...l, quantity } : l))); },
  remove(ids: string[]) { write(read().filter((l) => !ids.includes(l.variantId))); },
  clear() { write([]); },
};

export function BagLink() {
  const count = (useBag() ?? []).reduce((n, l) => n + l.quantity, 0);
  return (
    <Link href="/cart" className="relative grid size-11 place-items-center" aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <ShoppingBag size={21} strokeWidth={1.5} />
      {count > 0 && <span className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-oxblood px-1 text-xs font-medium text-white">{count}</span>}
    </Link>
  );
}
