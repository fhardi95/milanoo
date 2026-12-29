import type { Order, OrderItem } from '@/generated/prisma/client';
import { formatMoney } from '@/lib/money';

export const STATUS: Record<string, string> = { PENDING: 'Awaiting payment', PROCESSING: 'Being prepared', SHIPPED: 'Dispatched', DELIVERED: 'Delivered', CANCELLED: 'Cancelled', UNPAID: 'Not paid', PAID: 'Paid', FAILED: 'Payment failed', PARTIALLY_REFUNDED: 'Partly refunded', REFUNDED: 'Refunded' };
export const formatDate = (d: Date | string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Europe/London' }).format(new Date(d));

export function addressLines(order: Pick<Order, 'shippingName' | 'shippingAddress'>) {
  const a = (order.shippingAddress ?? {}) as Record<string, string | null>;
  return [order.shippingName, a.line1, a.line2, a.city, a.state, a.postal_code, a.country].filter(Boolean) as string[];
}

export function OrderDetail({ order }: { order: Order & { items: OrderItem[] } }) {
  const lines = addressLines(order);
  const safeTracking = order.trackingUrl?.startsWith('https://') ? order.trackingUrl : null;
  const row = (l: string, v: string, strong = false) => <div className={`flex justify-between py-1 ${strong ? 'border-t border-ink/60 pt-3 text-lg font-medium' : ''}`}><dt>{l}</dt><dd className="tabular-nums">{v}</dd></div>;
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
      <div>
        <ul className="border-t border-line">{order.items.map((i) => <li key={i.id} className="flex justify-between gap-4 border-b border-line py-4"><span>{i.productName} × {i.quantity}<span className="block text-sm text-moss">{i.variantName}</span></span><span className="tabular-nums">{formatMoney(i.unitPrice * i.quantity)}</span></li>)}</ul>
        <dl className="mt-4 ml-auto max-w-xs">
          {row('Subtotal', formatMoney(order.subtotal))}
          {order.discountTotal > 0 && row('Discount', `−${formatMoney(order.discountTotal)}`)}
          {row('Delivery', formatMoney(order.shippingTotal))}
          {row('Total', formatMoney(order.total), true)}
          {order.refundedTotal > 0 && row('Refunded', `−${formatMoney(order.refundedTotal)}`)}
        </dl>
      </div>
      <aside className="h-fit space-y-5 bg-mist p-6">
        <div><h2 className="text-xl">Status</h2><p>{STATUS[order.status]}. {STATUS[order.paymentStatus]}.</p></div>
        <div><h2 className="text-xl">Ordered</h2><p>{formatDate(order.createdAt)}</p></div>
        <div><h2 className="text-xl">Delivery</h2><p>{order.shippingMethod}</p>{lines.length > 0 && <address className="not-italic text-moss">{lines.map((l, i) => <span key={i} className="block">{l}</span>)}</address>}</div>
        {order.trackingNumber && <div><h2 className="text-xl">Tracking</h2><p>{order.trackingCarrier} {order.trackingNumber}</p>{safeTracking && <a className="link" href={safeTracking} rel="noopener noreferrer" target="_blank">Track parcel</a>}</div>}
      </aside>
    </div>
  );
}
