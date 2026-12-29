import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { auth } from './auth';
import { db } from './db';

export const getUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // Read the user row each request so a role change takes effect immediately.
  return db.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, role: true } });
});

export async function requireUser(next = '/account') {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Call at the top of every admin page and every admin action. */
export async function requireAdmin() {
  const user = await getUser();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'ADMIN') notFound();
  return user;
}
