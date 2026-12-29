import { toggleMessage } from '@/actions/admin';
import { Head } from '@/components/admin-ui';
import { formatDate } from '@/components/order-detail';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export default async function Messages() {
  await requireAdmin();
  const list = await db.contactMessage.findMany({ orderBy: [{ handled: 'asc' }, { createdAt: 'desc' }], take: 100 });
  return <div className="max-w-3xl"><Head title="Messages" />{list.length === 0 && <p className="text-moss">No messages.</p>}{list.map((m) => <article key={m.id} className="border-b border-line py-5"><h2 className="text-lg">{m.subject}</h2><p className="text-sm text-moss">{m.name}, <a className="link" href={`mailto:${m.email}`}>{m.email}</a>, {formatDate(m.createdAt)}</p><p className="my-3 whitespace-pre-wrap">{m.message}</p><form action={toggleMessage}><input type="hidden" name="id" value={m.id} /><button className="link text-sm">{m.handled ? 'Mark as not answered' : 'Mark as answered'}</button></form></article>)}</div>;
}
