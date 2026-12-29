import { saveCategory } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { Field, Head } from '@/components/admin-ui';
import type { Category } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

const Fields = ({ c }: { c?: Category }) => <div className="grid gap-4 md:grid-cols-3">{c && <input type="hidden" name="id" value={c.id} />}<Field name="name" label="Name" value={c?.name} required /><Field name="slug" label="Web address" value={c?.slug} hint={c && 'Changing this breaks existing links unless you add a redirect.'} /><Field name="position" label="Order in menu" type="number" min={0} value={c?.position ?? 0} /><div className="md:col-span-3"><Field name="description" label="Description" value={c?.description} area={3} /></div><Field name="seoTitle" label="Search title" value={c?.seoTitle} maxLength={70} /><div className="md:col-span-2"><Field name="seoDescription" label="Search description" value={c?.seoDescription} maxLength={170} /></div></div>;

export default async function Categories() {
  await requireAdmin();
  const list = await db.category.findMany({ orderBy: { position: 'asc' }, include: { _count: { select: { products: true } } } });
  return <div className="max-w-4xl"><Head title="Categories" />{list.map((c) => <details key={c.id} className="border-b border-line"><summary className="py-4 font-medium">{c.name} <span className="font-normal text-moss">({c._count.products} products)</span></summary><div className="pb-6"><ActionForm action={saveCategory} submit="Save"><Fields c={c} /></ActionForm>{c._count.products === 0 && <ActionForm action={saveCategory} submit="Delete category" buttonClass="btn btn-sm btn-danger" confirm={`Delete ${c.name}?`}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="intent" value="delete" /></ActionForm>}</div></details>)}<h2 className="mt-10 mb-4 text-xl">Add a category</h2><ActionForm action={saveCategory} submit="Add category" resetOnSuccess><Fields /></ActionForm></div>;
}
