import 'dotenv/config';
import { db } from '../lib/db';

async function main() {
  const email = process.argv[2]?.toLowerCase();
  if (!email) throw new Error('Usage: npm run admin:grant -- you@example.com');
  const { count } = await db.user.updateMany({ where: { email }, data: { role: 'ADMIN' } });
  console.log(count ? 'Admin access granted.' : 'No account has that email. Register on the site first.');
  await db.$disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
