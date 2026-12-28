export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.tavirae.com').replace(/\/$/, '');
export const SITE_NAME = 'Tavirae';
export const SITE_DESCRIPTION =
  'Full-length coats, 1950s-line dresses, evening and bridal pieces, lolita and boots. A small wardrobe for occasions, priced in pounds.';
export const MAX_ACTIVE_PRODUCTS = 50;

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Only same-site paths are safe to redirect to after sign-in. */
export function safePath(input: unknown, fallback = '/account') {
  return typeof input === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(input) ? input : fallback;
}
