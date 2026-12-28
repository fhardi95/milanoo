import Link from 'next/link';
import { Head } from '@/components/admin-ui';
import { formatDate } from '@/components/order-detail';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export default async function AdminBlog() {
  await requireAdmin();
  const posts = await db.blogPost.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, title: true, published: true, updatedAt: true } });
  return <><Head title="Journal" action={{ href: '/admin/blog/new', label: 'Write article' }} /><table className="table"><thead><tr><th>Title</th><th>State</th><th>Updated</th></tr></thead><tbody>{posts.map((p) => <tr key={p.id}><td><Link className="link" href={`/admin/blog/${p.id}`}>{p.title}</Link></td><td>{p.published ? 'Published' : 'Draft'}</td><td>{formatDate(p.updatedAt)}</td></tr>)}</tbody></table></>;
}
