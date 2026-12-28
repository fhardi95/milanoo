import { createServer } from 'node:http';

/** Minimal local stand-in for the Stripe endpoints we call. Honours idempotency keys. */
export function fakeStripe() {
  const sessions = new Map<string, Record<string, unknown>>();
  const seen = new Map<string, unknown>();
  const calls: { path: string; body: URLSearchParams }[] = [];
  const state = { failNext: false };
  let n = 0;
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c)).on('end', () => {
      const path = req.url!.split('?')[0], body = new URLSearchParams(raw), key = req.headers['idempotency-key'] as string | undefined;
      calls.push({ path, body });
      const send = (status: number, data: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
      if (state.failNext) { state.failNext = false; return send(400, { error: { type: 'invalid_request_error', message: 'refused' } }); }
      if (req.method === 'POST' && key && seen.has(key)) return send(200, seen.get(key));
      const id = `${Date.now()}_${++n}`;
      let out: Record<string, unknown> | undefined;
      const one = path.match(/^\/v1\/checkout\/sessions\/([^/]+)(\/expire)?$/);
      if (path === '/v1/coupons') out = { id: `co_${id}`, object: 'coupon' };
      else if (path === '/v1/checkout/sessions') {
        let sum = Number(body.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'));
        for (let i = 0; body.has(`line_items[${i}][quantity]`); i++) sum += Number(body.get(`line_items[${i}][quantity]`)) * Number(body.get(`line_items[${i}][price_data][unit_amount]`));
        if (body.has('discounts[0][coupon]')) sum -= Number(calls.findLast((c) => c.path === '/v1/coupons')!.body.get('amount_off'));
        out = { id: `cs_test_${id}`, object: 'checkout.session', status: 'open', payment_status: 'unpaid', currency: 'gbp', amount_total: sum, payment_intent: null, metadata: { orderId: body.get('metadata[orderId]') }, url: `http://${req.headers.host}/pay/cs_test_${id}` };
        sessions.set(out.id as string, out);
      } else if (one) {
        out = sessions.get(one[1]);
        if (out && one[2]) out.status = 'expired';
      }
      if (!out) return send(404, { error: { type: 'invalid_request_error', message: 'No such object' } });
      if (key) seen.set(key, out);
      send(200, out);
    });
  });
  const pay = (id: string) => Object.assign(sessions.get(id)!, { status: 'complete', payment_status: 'paid', payment_intent: `pi_${id}`, collected_information: { shipping_details: { name: 'A Tester', address: { line1: '1 High St', city: 'Leeds', postal_code: 'LS1 1AA', country: 'GB' } } } });
  return { server, sessions, state, pay };
}
