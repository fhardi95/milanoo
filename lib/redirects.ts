import 'server-only';
import { unstable_cache } from 'next/cache';
import { db } from './db';

const all = unstable_cache(() => db.redirect.findMany(), ['redirects'], { tags: ['settings'], revalidate: 300 });
export const findRedirect = async (path: string) => (await all()).find((r) => r.from === path)?.to ?? null;
