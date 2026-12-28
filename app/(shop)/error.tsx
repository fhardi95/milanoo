'use client';

export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  return <div className="wrap py-20"><h1 className="text-4xl">Something went wrong</h1><p className="mt-3 mb-7 text-moss">The page didn&apos;t load. Your bag is safe on this device.</p><button className="btn" onClick={reset}>Try again</button></div>;
}
