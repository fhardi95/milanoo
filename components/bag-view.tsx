'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { checkout, quoteBag, type Quote } from '@/actions/shop';
import { focusMain } from '@/lib/focus';
import { formatMoney } from '@/lib/money';
import { bag, useBag } from './bag';

/** Re-prices the bag on the server whenever it changes. Keeps showing the last quote while loading. */
function useQuote(shippingId = '', code = '') {
  const lines = useBag();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!lines) return;
    let live = true;
    quoteBag(lines, shippingId, code).then((q) => { if (live) { setQuote(q); setFailed(false); } }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [lines, shippingId, code]);
  return { lines, quote, failed };
}

const Loading = () => <p role="status" className="py-20 text-moss">Loading your bag…</p>;
const Failed = () => <p role="alert" className="py-20">We couldn&apos;t load your bag. Check your connection and refresh the page.</p>;

function Empty() {
  return (
    <div className="border-y border-line py-20">
      <p className="font-display text-3xl">Your bag is empty</p>
      <p className="mt-2 mb-7 text-moss">Anything you add is kept on this device until you check out.</p>
      <Link href="/shop" className="btn">Browse the shop</Link>
    </div>
  );
}

const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className={`flex justify-between gap-4 py-1.5 ${strong ? 'mt-2 border-t border-ink/60 pt-3 text-lg font-medium' : ''}`}><dt>{label}</dt><dd className="tabular-nums">{value}</dd></div>
);

export function CartView() {
  const { lines, quote, failed } = useQuote();
  if (lines?.length === 0) return <Empty />;
  if (failed && !quote) return <Failed />;
  if (!quote) return <Loading />;
  const blocked = quote.lines.some((l) => l.quantity > l.stock) || quote.lines.length === 0;
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
      <div>
        {quote.missing.length > 0 && (
          <div role="alert" className="mb-6 flex flex-wrap items-center gap-4 bg-mist p-4">
            <p>Some items in your bag are no longer sold.</p>
            <button className="link" onClick={() => { bag.remove(quote.missing); focusMain(); }}>Remove them</button>
          </div>
        )}
        <ul className="border-t border-line">
          {quote.lines.map((l) => (
            <li key={l.variantId} className="flex gap-5 border-b border-line py-6">
              <Link href={`/products/${l.slug}`} className="relative aspect-3/4 w-24 shrink-0 bg-mist md:w-28">
                {l.image && <Image src={l.image} alt="" fill sizes="112px" className="object-cover" />}
              </Link>
              <div className="flex min-w-0 grow flex-col">
                <div className="flex justify-between gap-4">
                  <Link href={`/products/${l.slug}`} className="font-display text-xl hover:underline">{l.name}</Link>
                  <p className="tabular-nums">{formatMoney(l.unitPrice * l.quantity)}</p>
                </div>
                <p className="text-moss">{l.variant}</p>
                {l.quantity > l.stock && <p role="alert" className="mt-1 text-oxblood">{l.stock === 0 ? 'Now sold out. Remove it to continue.' : `Only ${l.stock} left. Lower the quantity to continue.`}</p>}
                <div className="mt-auto flex items-center gap-5 pt-4">
                  <label className="flex items-center gap-2 text-sm">Quantity
                    <select className="field w-20 py-2" value={lines?.find((x) => x.variantId === l.variantId)?.quantity ?? l.quantity} onChange={(e) => bag.set(l.variantId, Number(e.target.value))}>
                      {Array.from({ length: Math.max(l.quantity, Math.min(10, l.stock)) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                    </select>
                  </label>
                  <button className="link text-sm" onClick={() => { bag.remove([l.variantId]); focusMain(); }} aria-label={`Remove ${l.name}`}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit bg-mist p-6 lg:sticky lg:top-28">
        <dl className="flex justify-between gap-4 text-lg font-medium"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(quote.subtotal)}</dd></dl>
        <p className="mt-2 mb-6 text-sm text-moss">Delivery and discount codes are worked out at checkout.</p>
        {blocked ? <button className="btn w-full" disabled>Checkout</button> : <Link href="/checkout" className="btn w-full">Checkout</Link>}
      </aside>
    </div>
  );
}

const ATTEMPT = 'tavirae_checkout';

export function CheckoutView({ email: initialEmail, paymentsReady }: { email: string; paymentsReady: boolean }) {
  const [email, setEmail] = useState(initialEmail);
  const [chosen, setChosen] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [code, setCode] = useState('');
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [firstMethod, setFirstMethod] = useState('');
  const shippingId = chosen || firstMethod;
  const { lines, quote, failed } = useQuote(shippingId, code);
  if (quote && !firstMethod && quote.shipping[0]) setFirstMethod(quote.shipping[0].id);

  useEffect(() => {
    // Returning with the browser's Back button can restore the page mid-submit.
    const wake = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    window.addEventListener('pageshow', wake);
    return () => window.removeEventListener('pageshow', wake);
  }, []);

  if (lines?.length === 0 && !busy) return <Empty />;
  if (failed && !quote) return <Failed />;
  if (!quote || !lines) return <Loading />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    // The same details reuse the same key, so a double submit can never create two orders.
    const print = JSON.stringify([lines, shippingId, code, email]);
    let last: { key: string; print: string } | null = null;
    try { last = JSON.parse(sessionStorage.getItem(ATTEMPT) ?? 'null'); } catch { /* Start fresh. */ }
    const key = last?.print === print ? last.key : crypto.randomUUID();
    try { sessionStorage.setItem(ATTEMPT, JSON.stringify({ key, print })); } catch { /* Not essential. */ }
    try {
      const result = await checkout({ key, replaces: last && last.key !== key ? last.key : undefined, email, lines, shippingId, discountCode: code, terms });
      if ('url' in result) { window.location.assign(result.url); return; }
      setError(result.error);
    } catch {
      setError('We could not reach the server. You have not been charged. Please try again.');
    }
    try { sessionStorage.removeItem(ATTEMPT); } catch { /* Not essential. */ }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-10">
        <section>
          <h2 className="mb-4 text-2xl">Contact</h2>
          <label className="label" htmlFor="email">Email address</label>
          <input id="email" className="field max-w-md" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <p className="hint">Your order confirmation goes here. No account needed.</p>
        </section>
        <fieldset>
          <legend className="mb-4 font-display text-2xl">Delivery</legend>
          {quote.shipping.length === 0 && <p role="alert" className="bg-mist p-4">Delivery is not set up yet, so orders can&apos;t be placed today.</p>}
          {quote.shipping.map((s) => (
            <label key={s.id} className="flex items-center gap-4 border border-line p-4 not-first:-mt-px has-checked:border-bottle has-checked:bg-mist">
              <input type="radio" name="shipping" className="size-4 accent-bottle" checked={shippingId === s.id} onChange={() => setChosen(s.id)} />
              <span className="grow"><span className="block font-medium">{s.name}</span><span className="text-sm text-moss">{s.minDays} to {s.maxDays} working days{s.freeOver !== null && `, free over ${formatMoney(s.freeOver)}`}</span></span>
              <span className="tabular-nums">{s.freeOver !== null && quote.subtotal - quote.discountTotal >= s.freeOver ? 'Free' : formatMoney(s.price)}</span>
            </label>
          ))}
          <p className="hint">You&apos;ll enter your delivery address on the secure payment page.</p>
        </fieldset>
        <section>
          <h2 className="mb-4 text-2xl">Discount code</h2>
          <div className="flex max-w-md gap-3">
            <input className="field uppercase" aria-label="Discount code" value={codeInput} maxLength={40} onChange={(e) => setCodeInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setCode(codeInput.trim()); } }} />
            <button type="button" className="btn btn-line" onClick={() => setCode(codeInput.trim())}>Apply</button>
          </div>
          <p role="status" className={`mt-2 text-sm ${quote.discountOk ? 'text-bottle' : 'text-oxblood'}`}>{quote.discountMessage}</p>
        </section>
      </div>
      <aside className="h-fit bg-mist p-6 lg:sticky lg:top-28">
        <h2 className="mb-4 text-2xl">Your order</h2>
        <ul className="mb-4 space-y-3 border-b border-line pb-4">
          {quote.lines.map((l) => <li key={l.variantId} className="flex justify-between gap-4 text-sm"><span>{l.name} × {l.quantity}<span className="block text-moss">{l.variant}</span></span><span className="tabular-nums">{formatMoney(l.unitPrice * l.quantity)}</span></li>)}
        </ul>
        <dl>
          <Row label="Subtotal" value={formatMoney(quote.subtotal)} />
          {quote.discountTotal > 0 && <Row label="Discount" value={`−${formatMoney(quote.discountTotal)}`} />}
          <Row label="Delivery" value={shippingId ? formatMoney(quote.shippingTotal) : 'Not available'} />
          <Row label="Total" value={formatMoney(quote.total)} strong />
        </dl>
        <label className="my-5 flex gap-3 text-sm">
          <input type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-bottle" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>I agree to the <Link className="link" href="/terms-of-sale" target="_blank">terms of sale</Link> and have read the <Link className="link" href="/privacy-policy" target="_blank">privacy policy</Link>.</span>
        </label>
        <p role="alert" className="mb-3 text-sm text-oxblood">{error}</p>
        <button className="btn w-full" disabled={busy || !paymentsReady || !shippingId || quote.lines.length === 0}>{busy ? 'Opening payment…' : `Pay ${formatMoney(quote.total)}`}</button>
        <p className="mt-3 text-sm text-moss">{paymentsReady ? 'Payment is taken on Stripe’s secure page. We never see your card number.' : 'Card payment is not switched on yet, so orders can’t be placed today.'}</p>
      </aside>
    </form>
  );
}
