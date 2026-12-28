import { timingSafeEqual } from 'node:crypto';
import { settleStaleOrders } from '@/lib/orders';

/** Safety net for missed webhooks: settles unpaid orders that are past their reservation. */
export async function GET(request: Request) {
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ''}`);
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  if (!process.env.CRON_SECRET || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response('Unauthorized', { status: 401 });
  }
  return Response.json({ checked: await settleStaleOrders() });
}
