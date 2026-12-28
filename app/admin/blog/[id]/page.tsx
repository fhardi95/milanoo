import { notFound } from 'next/navigation';
import { savePost } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { Check, Field, Head } from '@/components/admin-ui';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const p = id === 'new' ? null : await db.blogPost.findUnique({ where: { id } });
  if (id !== 'new' && !p) notFound();
  return <div className="max-w-3xl"><Head title={p?.title ?? 'Write article'} action={p?.published ? { href: `/blog/${p.slug}`, label: 'View article' } : undefined} /><ActionForm action={savePost} submit="Save" className="space-y-5">{p && <input type="hidden" name="id" value={p.id} />}<Field name="title" label="Title" value={p?.title} required /><Field name="slug" label="Web address" value={p?.slug} hint="Leave empty to create it from the title." /><Field name="excerpt" label="Summary" value={p?.excerpt} area={2} required /><Field name="body" label="Article (Markdown)" value={p?.body} area={18} required /><Field name="coverUrl" label="Cover image address" value={p?.coverUrl} /><Field name="seoTitle" label="Search title" value={p?.seoTitle} maxLength={70} /><Field name="seoDescription" label="Search description" value={p?.seoDescription} maxLength={170} /><Check name="published" label="Published" checked={p?.published} /></ActionForm>{p && <ActionForm action={savePost} submit="Delete article" buttonClass="btn btn-sm btn-danger" confirm="Delete this article for good?"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="intent" value="delete" /></ActionForm>}</div>;
}
