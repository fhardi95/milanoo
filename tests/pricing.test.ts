import { describe, expect, it } from 'vitest';
import { makeConsent, parseConsent } from '@/lib/consent';
import { parseMoney } from '@/lib/money';
import { computeTotals, discountProblem, type DiscountRule } from '@/lib/pricing';
import { safePath, slugify } from '@/lib/site';

const code = (o: Partial<DiscountRule> = {}): DiscountRule => ({ type: 'PERCENT', value: 10, minSubtotal: 0, maxUses: null, usedCount: 0, startsAt: null, endsAt: null, active: true, ...o });
const lines = [{ unitPrice: 1999, quantity: 2 }, { unitPrice: 500, quantity: 1 }];

describe('totals', () => {
  it('adds lines and delivery', () => expect(computeTotals(lines, null, { price: 495, freeOver: null })).toEqual({ subtotal: 4498, discountTotal: 0, shippingTotal: 495, total: 4993 }));
  it('rounds percentages to a whole penny', () => expect(computeTotals(lines, code({ value: 15 }), null).discountTotal).toBe(675));
  it('never discounts below zero', () => expect(computeTotals(lines, code({ type: 'FIXED', value: 99999 }), null).total).toBe(0));
  it('judges free delivery after the discount', () => {
    const rule = { price: 495, freeOver: 4400 };
    expect(computeTotals(lines, null, rule).shippingTotal).toBe(0);
    expect(computeTotals(lines, code(), rule).shippingTotal).toBe(495);
  });
});

describe('discount rules', () => {
  const now = new Date('2026-06-01');
  it.each([
    ['missing', null], ['inactive', code({ active: false })], ['not started', code({ startsAt: new Date('2026-07-01') })],
    ['expired', code({ endsAt: new Date('2026-05-01') })], ['used up', code({ maxUses: 1, usedCount: 1 })], ['below minimum', code({ minSubtotal: 5000 })],
  ])('rejects a code that is %s', (_n, d) => expect(discountProblem(d, 4498, now)).toBeTruthy());
  it('accepts a valid code', () => expect(discountProblem(code({ minSubtotal: 4498 }), 4498, now)).toBeNull());
});

describe('input helpers', () => {
  it('parses money strictly', () => {
    expect([parseMoney('12.5'), parseMoney('£3'), parseMoney('0.07')]).toEqual([1250, 300, 7]);
    expect([parseMoney('-1'), parseMoney('1e3'), parseMoney('1.234'), parseMoney('')]).toEqual([null, null, null, null]);
  });
  it('only allows same-site redirects', () => {
    expect(safePath('/checkout')).toBe('/checkout');
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', undefined]) expect(safePath(bad)).toBe('/account');
  });
  it('makes slugs', () => expect(slugify("Women's Café Coat")).toBe('womens-cafe-coat'));
  it('ignores malformed consent', () => {
    expect(parseConsent('nonsense')).toBeNull();
    expect(parseConsent(encodeURIComponent('{"v":0,"analytics":true,"marketing":true}'))).toBeNull();
    expect(parseConsent(encodeURIComponent(JSON.stringify(makeConsent(true, false))))).toEqual({ v: 1, analytics: true, marketing: false });
  });
});
