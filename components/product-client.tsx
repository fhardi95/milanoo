'use client';

import { Heart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { isSaved, toggleWishlist } from '@/actions/shop';
import type { StoreVariant } from '@/lib/catalog';
import { bag } from './bag';

export function Gallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [i, setI] = useState(0);
  const main = images[i];
  if (!main) return <div className="aspect-3/4 bg-mist" />;
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {images.length > 1 && (
        <div className="flex gap-3 md:flex-col">
          {images.map((img, n) => (
            <button key={img.url} onClick={() => setI(n)} aria-label={`Show image ${n + 1} of ${name}`} aria-pressed={n === i} className="relative aspect-3/4 w-16 bg-mist aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-bottle">
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-3/4 grow bg-mist"><Image src={main.url} alt={main.alt} fill preload sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" /></div>
    </div>
  );
}

export function BuyBox({ productId, variants }: { productId: string; variants: StoreVariant[] }) {
  const colours = [...new Set(variants.map((v) => v.colour))];
  const first = variants.find((v) => v.stock > 0) ?? variants[0];
  const [colour, setColour] = useState(first?.colour ?? '');
  const [size, setSize] = useState(first?.size ?? '');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const inColour = variants.filter((v) => v.colour === colour);
  const variant = inColour.find((v) => v.size === size);
  const max = Math.min(10, variant?.stock ?? 0);
  const qty = Math.min(quantity, Math.max(1, max));
  const option = 'relative grid min-h-11 min-w-12 place-items-center border border-[#8b9691] px-4 has-checked:border-bottle has-checked:bg-bottle has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-bottle';

  return (
    <div className="space-y-6">
      {colours.some(Boolean) && (
        <fieldset><legend className="label">Colour</legend>
          <div className="flex flex-wrap gap-2">{colours.map((c) => (
            <label key={c} className={option}><input type="radio" name="colour" className="absolute inset-0 opacity-0" checked={c === colour} onChange={() => { setColour(c); const s = variants.filter((v) => v.colour === c); if (!s.some((v) => v.size === size)) setSize(s[0].size); setAdded(false); }} />{c}</label>
          ))}</div>
        </fieldset>
      )}
      {inColour.some((v) => v.size) && (
        <fieldset><legend className="label">Size</legend>
          <div className="flex flex-wrap gap-2">{inColour.map((v) => (
            <label key={v.id} className={`${option} ${v.stock === 0 ? 'text-moss line-through' : ''}`}><input type="radio" name="size" className="absolute inset-0 opacity-0" checked={v.size === size} onChange={() => { setSize(v.size); setAdded(false); }} />{v.size}{v.stock === 0 && <span className="sr-only"> (sold out)</span>}</label>
          ))}</div>
          <Link href="/size-guide" className="link mt-3 inline-block text-sm">How to measure</Link>
        </fieldset>
      )}
      <p className={variant?.stock ? 'text-moss' : 'text-oxblood'}>{!variant || variant.stock === 0 ? 'Sold out' : variant.stock <= 3 ? `Only ${variant.stock} left` : 'In stock'}</p>
      <div className="flex gap-3">
        <select className="field w-20" aria-label="Quantity" value={qty} disabled={max === 0} onChange={(e) => setQuantity(Number(e.target.value))}>
          {Array.from({ length: Math.max(1, max) }, (_, n) => <option key={n}>{n + 1}</option>)}
        </select>
        <button className="btn grow" disabled={!variant || max === 0} onClick={() => { bag.add(variant!.id, qty, variant!.stock); setAdded(true); }}>{max === 0 ? 'Sold out' : 'Add to bag'}</button>
        <WishlistButton productId={productId} />
      </div>
      <p role="status" className="min-h-6">{added && <>Added to your bag. <Link href="/cart" className="link font-medium">View bag</Link></>}</p>
    </div>
  );
}

function WishlistButton({ productId }: { productId: string }) {
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  useEffect(() => { isSaved(productId).then(setSaved, () => {}); }, [productId]);
  return (
    <button className="grid size-12 shrink-0 place-items-center border border-[#8b9691] hover:border-bottle" aria-pressed={saved} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} disabled={pending}
      onClick={() => start(async () => {
        const r = await toggleWishlist(productId);
        if (!r.signedIn) router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        else setSaved(r.saved);
      })}>
      <Heart size={20} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} className={saved ? 'text-oxblood' : ''} />
    </button>
  );
}
