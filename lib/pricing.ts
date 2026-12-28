export type PricedLine = { unitPrice: number; quantity: number };
export type DiscountRule = {
  type: 'PERCENT' | 'FIXED';
  value: number;
  minSubtotal: number;
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
};
export type ShippingRule = { price: number; freeOver: number | null };

export const MAX_QTY = 10;

/** Why a discount cannot be used, or null when it can. */
export function discountProblem(d: DiscountRule | null, subtotal: number, now = new Date()): string | null {
  if (!d || !d.active) return 'This code is not valid.';
  if (d.startsAt && now < d.startsAt) return 'This code is not active yet.';
  if (d.endsAt && now > d.endsAt) return 'This code has expired.';
  if (d.maxUses !== null && d.usedCount >= d.maxUses) return 'This code has been fully used.';
  if (subtotal < d.minSubtotal) return `Spend £${(d.minSubtotal / 100).toFixed(2)} or more to use this code.`;
  return null;
}

/** All amounts in pence. Free delivery is judged on the subtotal after discount. */
export function computeTotals(lines: PricedLine[], discount: DiscountRule | null, shipping: ShippingRule | null) {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  let discountTotal = 0;
  if (discount) {
    discountTotal =
      discount.type === 'PERCENT' ? Math.round((subtotal * discount.value) / 100) : Math.min(discount.value, subtotal);
  }
  const goods = subtotal - discountTotal;
  const shippingTotal = !shipping ? 0 : shipping.freeOver !== null && goods >= shipping.freeOver ? 0 : shipping.price;
  return { subtotal, discountTotal, shippingTotal, total: goods + shippingTotal };
}
