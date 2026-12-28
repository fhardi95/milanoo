'use client';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return <html lang="en-GB"><body style={{ fontFamily: 'Georgia, serif', padding: '4rem 1.5rem', color: '#16201c' }}><h1>Tavirae is temporarily unavailable</h1><p>Please try again in a moment.</p><button onClick={reset}>Try again</button></body></html>;
}
