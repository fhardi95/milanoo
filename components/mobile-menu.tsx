'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button className="grid size-11 place-items-center lg:hidden" aria-label="Open menu" onClick={() => ref.current?.showModal()}><Menu size={22} strokeWidth={1.5} /></button>
      <dialog ref={ref} aria-label="Menu" className="on-dark m-0 h-dvh max-h-none w-full max-w-sm overflow-y-auto bg-bottle p-6 text-white backdrop:bg-black/50" onClick={(e) => { if (e.target === ref.current) close(); }}>
        <button className="mb-6 ml-auto grid size-11 place-items-center" aria-label="Close menu" onClick={close}><X size={24} strokeWidth={1.5} /></button>
        <form action="/search" className="mb-6 flex" role="search"><input name="q" type="search" aria-label="Search" placeholder="Search the shop" className="w-full border border-white/60 bg-transparent px-3 py-3 placeholder:text-white/80" /><button className="border border-l-0 border-white/60 px-4">Search</button></form>
        <nav className="flex flex-col">{links.map((l) => <Link key={l.href} href={l.href} onClick={close} className="border-b border-white/20 py-3.5 font-display text-2xl">{l.label}</Link>)}</nav>
      </dialog>
    </>
  );
}
