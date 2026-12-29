export const CONSENT_COOKIE = 'tavirae_consent';
const VERSION = 1;
export type Consent = { v: number; analytics: boolean; marketing: boolean };

export function parseConsent(raw: string | undefined | null): Consent | null {
  try {
    const c = JSON.parse(decodeURIComponent(raw ?? ''));
    return c?.v === VERSION && typeof c.analytics === 'boolean' && typeof c.marketing === 'boolean' ? c : null;
  } catch {
    return null;
  }
}

export const makeConsent = (analytics: boolean, marketing: boolean): Consent => ({ v: VERSION, analytics, marketing });
