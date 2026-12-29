import { describe, expect, it } from 'vitest';
import { CANDIDATES, CATEGORIES, FEATURED } from '@/prisma/candidates';

/** Colour words used in product names, and the colour a shopper should then be offered. */
const WORDS: Record<string, string> = {
  Black: 'Black', White: 'White', Ivory: 'Ivory', Cream: 'Cream', Oatmeal: 'Cream', Camel: 'Camel', Toffee: 'Brown', Grey: 'Grey', Slate: 'Grey', Silver: 'Silver',
  Burgundy: 'Burgundy', Red: 'Red', Scarlet: 'Red', Rose: 'Pink', Plum: 'Plum', Lilac: 'Lilac', Blue: 'Blue', Cobalt: 'Blue', Cornflower: 'Blue', Green: 'Green', Emerald: 'Green', Sage: 'Green', Lemon: 'Yellow', Leopard: 'Leopard',
};

describe('starter catalogue', () => {
  it.each(CANDIDATES)('%s has a colour that matches its name', (_id, category, name, _short, colour) => {
    expect(colour).toBeTruthy();
    const word = name.split(/[\s-]/).find((w) => WORDS[w]);
    if (word) expect(colour).toBe(WORDS[word]);
    expect(CATEGORIES.some((c) => c.slug === category)).toBe(true);
  });
  it('has fifty different pieces, and features only those', () => {
    const ids = CANDIDATES.map(([id]) => id);
    expect(new Set(ids).size).toBe(50);
    expect(ids).toEqual(expect.arrayContaining(FEATURED));
  });
});
