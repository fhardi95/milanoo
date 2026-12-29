import 'server-only';
import Stripe from 'stripe';

export function stripeMode(): 'off' | 'test' | 'live' | 'live-blocked' {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return 'off';
  if (/^(sk|rk)_test_/.test(key)) return 'test';
  return process.env.STRIPE_LIVE_ENABLED === 'true' ? 'live' : 'live-blocked';
}

let client: Stripe | undefined;

export function getStripe() {
  const mode = stripeMode();
  if (mode === 'off') throw new Error('STRIPE_SECRET_KEY is not set');
  if (mode === 'live-blocked') throw new Error('Live Stripe key present but STRIPE_LIVE_ENABLED is not "true"');
  // STRIPE_API_HOST lets the integration tests point at a local stand-in.
  const host = process.env.NODE_ENV !== 'production' ? process.env.STRIPE_API_HOST : undefined;
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY!, host ? { host: host.split(':')[0], port: Number(host.split(':')[1]), protocol: 'http' } : {});
  return client;
}
