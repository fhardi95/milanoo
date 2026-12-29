# Tavirae

E-commerce shop for tavirae.com: Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL with Prisma, Better Auth, Stripe Checkout and Resend.

## Run it locally

```bash
npm install
docker run -d --name tavirae-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=tavirae -p 127.0.0.1:5433:5432 postgres:17-alpine
cp .env.example .env     # DATABASE_URL=postgresql://postgres:dev@127.0.0.1:5433/tavirae
npm run db:deploy        # create the tables
npm run db:seed          # categories, 50 draft products, 2 draft articles
npm run dev
```

`SEED_DEMO=true npm run db:seed` on an empty **local** database publishes the drafts with pretend stock, so you can try the shop. It refuses to run against any other host.

To get into `/admin`, register on the site, then run `npm run admin:grant -- you@example.com`.

## Checks

```bash
npm run lint && npm run typecheck && npm test
```

Tests need a local database called `tavirae_test`:

```bash
docker exec tavirae-pg createdb -U postgres tavirae_test
DATABASE_URL=postgresql://postgres:dev@127.0.0.1:5433/tavirae_test npm run db:deploy
```

## Go live

Do these before merging to `main`. Without a database the site cannot load.

1. **Database:** create a PostgreSQL database. Set `DATABASE_URL` and `DIRECT_URL` in Vercel. From your machine, with those values set, run `npm run db:deploy` and `npm run db:seed`. Migrations never run by themselves during a deploy.
   With **Supabase**, copy both addresses from **Connect** in the dashboard:
   - `DATABASE_URL`: transaction pooler, port 6543, ending in `?uselibpqcompat=true&sslmode=require`
   - `DIRECT_URL`: session pooler, port 5432, ending in `?sslmode=require`

   Turn the Data API off in the Supabase settings: the shop does not use it. Row level security is on for every table as a second barrier, so any new table needs `ENABLE ROW LEVEL SECURITY` in its migration.
2. **Other variables:** set `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_SECRET` and `CRON_SECRET`. See `.env.example`.
3. **Stripe, test mode:** set `STRIPE_SECRET_KEY` (`sk_test_…`). Add a webhook endpoint at `/api/stripe/webhook` for these events, and set `STRIPE_WEBHOOK_SECRET`:
   `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `payment_intent.payment_failed`, `charge.refunded`.
4. **Email:** verify your domain in Resend, then set `RESEND_API_KEY` and `EMAIL_FROM`. Password resets and confirmations depend on it.
5. **Image uploads:** add a Vercel Blob store and set `BLOB_READ_WRITE_TOKEN`.
6. **In `/admin`:** fill in business details, set a real delivery option, read every policy page, then confirm and publish products.
7. **Real payments:** after a complete test order and refund, swap in live Stripe keys, add a live webhook, and set `STRIPE_LIVE_ENABLED=true`. Live keys are refused until then.

## How it works

- **Products** start as drafts. Making one active needs an image and a tick to confirm supply, image rights and facts. The database itself enforces that tick and the limit of 50 active products.
- **Checkout** (`lib/orders.ts`): the browser sends variant IDs and quantities only. The server prices the order, reserves stock, then opens Stripe Checkout. An order becomes paid only from a verified Stripe result for the exact amount.
- **Unpaid orders** return their stock when Stripe says the session expired. A daily job (`vercel.json`) catches any missed webhook.
- **Admin**: every page and action calls `requireAdmin()`, which reads the role from the database.
- **Old affiliate URLs** (`/category/<category>/<title>-<id>`) redirect to the matching product if it is active, otherwise to its category. More redirects can be added in Settings.
- **Cookies**: Google Analytics and Meta Pixel load only after consent.
- `data/products.json` is the old affiliate feed. Only the seed script reads it.
