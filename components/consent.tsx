'use client';

import Script from 'next/script';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { CONSENT_COOKIE, makeConsent, parseConsent, type Consent } from '@/lib/consent';
import { focusMain } from '@/lib/focus';

const listeners = new Set<() => void>();
const readRaw = () => document.cookie.split('; ').find((c) => c.startsWith(`${CONSENT_COOKIE}=`))?.slice(CONSENT_COOKIE.length + 1) ?? '';
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** undefined while rendering on the server, null when no choice has been made. */
function useConsent(): Consent | null | undefined {
  const raw = useSyncExternalStore<string | undefined>(subscribe, readRaw, () => undefined);
  return raw === undefined ? undefined : parseConsent(raw);
}

function save(next: Consent, previous: Consent | null | undefined) {
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(next))}; path=/; max-age=${60 * 60 * 24 * 182}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
  if ((previous?.analytics && !next.analytics) || (previous?.marketing && !next.marketing)) {
    // Withdrawn: delete the cookies those tools set, then reload so their scripts stop running.
    const host = location.hostname.split('.');
    for (const name of document.cookie.split('; ').map((c) => c.split('=')[0]).filter((n) => /^(_ga|_gid|_gat|_fbp|_fbc)/.test(n))) {
      for (const domain of ['', ...host.map((_, i) => `; domain=.${host.slice(i).join('.')}`)]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
    location.reload();
    return;
  }
  listeners.forEach((l) => l());
}

export function ConsentPreferences() {
  const consent = useConsent();
  const [edit, setEdit] = useState<{ analytics: boolean; marketing: boolean } | null>(null);
  const [done, setDone] = useState(false);
  if (consent === undefined) return <p className="text-moss">Loading your choices…</p>;
  const value = edit ?? { analytics: consent?.analytics ?? false, marketing: consent?.marketing ?? false };
  const commit = (a: boolean, m: boolean) => { setEdit({ analytics: a, marketing: m }); setDone(true); save(makeConsent(a, m), consent); };
  const row = (id: 'analytics' | 'marketing', title: string, text: string) => (
    <label className="flex gap-4 border-b border-line py-5"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-bottle" checked={value[id]} onChange={(e) => { setDone(false); setEdit({ ...value, [id]: e.target.checked }); }} /><span><b className="font-medium">{title}</b><span className="block text-moss">{text}</span></span></label>
  );
  return (
    <div className="max-w-2xl">
      <div className="flex gap-4 border-y border-line py-5"><input type="checkbox" checked disabled className="mt-1 size-5 shrink-0" aria-label="Essential cookies, always on" /><span><b className="font-medium">Essential (always on)</b><span className="block text-moss">Keep you signed in, remember your bag and store this choice.</span></span></div>
      {row('analytics', 'Analytics', 'Google Analytics, to see which pages are used.')}
      {row('marketing', 'Marketing', 'Meta Pixel, to measure adverts on Facebook and Instagram.')}
      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn" onClick={() => commit(value.analytics, value.marketing)}>Save choices</button>
        <button className="btn btn-line" onClick={() => commit(false, false)}>Reject non-essential</button>
        <button className="btn btn-line" onClick={() => commit(true, true)}>Accept all</button>
      </div>
      <p role="status" className="mt-4 text-bottle">{done && 'Your choices are saved.'}</p>
    </div>
  );
}

export function ConsentGate({ gaId, pixelId }: { gaId?: string; pixelId?: string }) {
  const consent = useConsent();
  // The banner disappears with the button that had focus, so hand focus back to the page.
  const choose = (all: boolean) => { save(makeConsent(all, all), consent); focusMain(); };
  const ga = gaId && /^G-[A-Z0-9]+$/.test(gaId) ? gaId : null;
  const pixel = pixelId && /^\d+$/.test(pixelId) ? pixelId : null;
  return (
    <>
      {consent === null && (
        <section aria-label="Cookie choices" className="cookie-banner fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white p-5 shadow-[0_-8px_30px_rgb(0_0_0/0.08)] md:inset-x-auto md:bottom-6 md:left-6 md:max-w-md md:border">
          <h2 className="text-xl">Cookies on Tavirae</h2>
          <p className="mt-2 mb-4 text-sm text-moss">We use essential cookies to run the shop. With your permission we also use analytics and marketing cookies. See the <Link className="link" href="/cookie-policy">cookie policy</Link>.</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-sm px-2" onClick={() => choose(true)}>Accept all</button>
            <button className="btn btn-sm px-2" onClick={() => choose(false)}>Reject non-essential</button>
            <Link href="/cookie-preferences" className="link col-span-2 py-2 text-center text-sm">Customise</Link>
          </div>
        </section>
      )}
      {consent?.analytics && ga && (<><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} /><Script id="ga">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script></>)}
      {consent?.marketing && pixel && <Script id="fbq">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`}</Script>}
    </>
  );
}
