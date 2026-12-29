import 'server-only';
import { unstable_cache } from 'next/cache';
import { db } from './db';

export const getSettings = unstable_cache(
  async () => (await db.storeSettings.findUnique({ where: { id: 1 } })) ?? db.storeSettings.create({ data: { id: 1 } }),
  ['settings'],
  { tags: ['settings'], revalidate: 300 },
);

export const getShippingMethods = unstable_cache(
  () => db.shippingSettings.findMany({ where: { active: true }, orderBy: { position: 'asc' } }),
  ['shipping'],
  { tags: ['settings'], revalidate: 300 },
);
