const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

export const formatMoney = (pence: number) => gbp.format(pence / 100);

/** "12.50" -> 1250. Returns null for anything that is not a plain amount. */
export function parseMoney(input: string): number | null {
  const s = input.trim().replace(/^£/, '');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const [pounds, pence = ''] = s.split('.');
  return Number(pounds) * 100 + Number(pence.padEnd(2, '0'));
}
