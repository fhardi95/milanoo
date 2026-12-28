import 'server-only';
import { headers } from 'next/headers';
import { db } from './db';

/** Fixed-window limiter in Postgres. Returns false when the caller is over the limit. */
export async function allow(action: string, max: number, windowSeconds: number) {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const now = Date.now();
  const cutoff = now - windowSeconds * 1000;
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
    VALUES (gen_random_uuid()::text, ${`app:${action}:${ip}`}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "lastRequest" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN ${now} ELSE "RateLimit"."lastRequest" END
    RETURNING "count"`;
  return rows[0].count <= max;
}
