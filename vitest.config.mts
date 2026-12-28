import path from 'node:path';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;

export default defineConfig({
  resolve: { alias: { '@': root, 'server-only': path.resolve(root, 'tests/empty.ts') } },
  test: {
    include: ['tests/**/*.test.ts'],
    fileParallelism: false, // The integration files share one database.
    env: {
      // Integration tests use their own local database, never the one in .env.
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:dev@127.0.0.1:5433/tavirae_test',
      STRIPE_SECRET_KEY: 'sk_test_local', STRIPE_WEBHOOK_SECRET: 'whsec_test', STRIPE_API_HOST: '127.0.0.1:12111', RESEND_API_KEY: '', CRON_SECRET: 'cron',
    },
  },
});
