import 'server-only';
import { Resend } from 'resend';
import { formatMoney } from './money';
import { SITE_NAME, SITE_URL } from './site';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Sends one email. Never throws: a mail failure must not undo an order. Returns whether it was accepted. */
export async function sendEmail(to: string, subject: string, bodyHtml: string, replyTo?: string): Promise<boolean> {
  if (!emailConfigured()) {
    console.warn(`[email] Not configured; skipped "${subject}"`);
    return false;
  }
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: process.env.EMAIL_FROM!,
      to,
      subject,
      replyTo,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#16201c;line-height:1.55">
<p style="font-family:Georgia,serif;font-size:24px;letter-spacing:4px;color:#0f3d2e;margin:24px 0">TAVIRAE</p>${bodyHtml}
<p style="font-size:12px;color:#5b6661;border-top:1px solid #d9dedb;padding-top:16px;margin-top:32px">${SITE_NAME} · ${esc(SITE_URL)}</p></div>`,
    });
    if (error) console.error('[email] Rejected:', error.name);
    return !error;
  } catch (e) {
    console.error('[email] Failed:', e instanceof Error ? e.message : e);
    return false;
  }
}

const button = (href: string, label: string) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#0f3d2e;color:#fff;padding:12px 22px;text-decoration:none">${esc(label)}</a></p>`;

export const sendPasswordReset = (to: string, url: string) =>
  sendEmail(to, 'Reset your Tavirae password', `<p>Use the link below to choose a new password. It works for one hour.</p>${button(url, 'Choose a new password')}<p>If you didn't ask for this, ignore this email and your password stays the same.</p>`);

type MailOrder = {
  number: string; token: string; email: string; subtotal: number; discountTotal: number; shippingTotal: number; total: number;
  trackingCarrier?: string | null; trackingNumber?: string | null; trackingUrl?: string | null;
  items: { productName: string; variantName: string; quantity: number; unitPrice: number }[];
};

export function sendOrderConfirmation(o: MailOrder) {
  const rows = o.items
    .map((i) => `<tr><td style="padding:8px 0">${esc(i.productName)}${i.variantName ? `<br><small>${esc(i.variantName)}</small>` : ''} × ${i.quantity}</td><td align="right">${formatMoney(i.unitPrice * i.quantity)}</td></tr>`)
    .join('');
  return sendEmail(o.email, `Order ${o.number} confirmed`, `<p>Thank you. We've received your payment for order <b>${esc(o.number)}</b>.</p>
<table width="100%" style="border-collapse:collapse">${rows}
${o.discountTotal ? `<tr><td>Discount</td><td align="right">−${formatMoney(o.discountTotal)}</td></tr>` : ''}
<tr><td>Delivery</td><td align="right">${formatMoney(o.shippingTotal)}</td></tr>
<tr><td style="padding-top:8px"><b>Total</b></td><td align="right"><b>${formatMoney(o.total)}</b></td></tr></table>
${button(`${SITE_URL}/order-confirmation/${o.token}`, 'View your order')}`);
}

export function sendShipped(o: MailOrder) {
  const track = o.trackingNumber ? `<p>${esc(o.trackingCarrier || 'Tracking')}: <b>${esc(o.trackingNumber)}</b></p>` : '';
  return sendEmail(o.email, `Order ${o.number} is on its way`, `<p>Order <b>${esc(o.number)}</b> has been dispatched.</p>${track}${button(o.trackingUrl || `${SITE_URL}/order-confirmation/${o.token}`, o.trackingUrl ? 'Track parcel' : 'View your order')}`);
}

export const sendContactNotification = (to: string, m: { name: string; email: string; subject: string; message: string }) =>
  sendEmail(to, `Website message: ${m.subject}`, `<p>From ${esc(m.name)} (${esc(m.email)})</p><p style="white-space:pre-wrap">${esc(m.message)}</p>`, m.email);
