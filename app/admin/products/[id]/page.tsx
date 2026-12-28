import { notFound } from 'next/navigation';
import { deleteProduct } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { Check, Field, Head, pounds, SavedNote } from '@/components/admin-ui';
import { ProductForm } from '@/components/product-form';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === 'new';
  const [p, categories, others] = await Promise.all([
    isNew ? null : db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: 'asc' } }, variants: { orderBy: { position: 'asc' }, include: { inventory: true } }, related: { select: { id: true } } } }),
    db.category.findMany({ orderBy: { position: 'asc' } }),
    db.product.findMany({ where: { id: { not: id }, status: { not: 'ARCHIVED' } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
  ]);
  if (!isNew && !p) notFound();
  const specs = ((p?.specifications ?? []) as { name: string; value: string }[]).map((s) => `${s.name}: ${s.value}`).join('\n');
  return (
    <div className="max-w-5xl">
      <Head title={p?.name ?? 'Add product'} action={p?.status === 'ACTIVE' ? { href: `/products/${p.slug}`, label: 'View in shop' } : undefined} />
      <SavedNote code={(await searchParams).saved} />
      <ProductForm key={p?.updatedAt.toISOString() ?? 'new'} id={p?.id} images={p?.images.map(({ url, alt }) => ({ url, alt })) ?? []} variants={p?.variants.map((v) => ({ id: v.id, sku: v.sku, size: v.size, colour: v.colour, quantity: v.inventory?.quantity ?? 0, was: v.inventory?.quantity ?? 0, lowStockThreshold: v.inventory?.lowStockThreshold ?? 3 })) ?? [{ sku: '', size: '', colour: '', quantity: 0, was: 0, lowStockThreshold: 3 }]}>
        <section className="panel grid gap-5 md:grid-cols-2">
          <Field name="name" label="Name" value={p?.name} required maxLength={120} />
          <Field name="slug" label="Web address" value={p?.slug} hint="Leave empty to create it from the name." />
          <label><span className="label">Category</span><select name="categoryId" className="field" defaultValue={p?.categoryId} required>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label><span className="label">Status</span><select name="status" className="field" defaultValue={p?.status ?? 'DRAFT'}><option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option></select></label>
          <div className="md:col-span-2"><Field name="shortDescription" label="Short description" value={p?.shortDescription} required maxLength={300} /></div>
          <div className="md:col-span-2"><Field name="description" label="Full description (Markdown)" value={p?.description} area={8} required /></div>
          <div className="space-y-3 md:col-span-2"><Check name="supplyConfirmed" checked={p?.supplyConfirmed} label="Supply, images and facts confirmed: I can supply this, I may use these images, and the description is accurate. Needed before it can be active." /><Check name="featured" checked={p?.featured} label="Feature on the homepage" /></div>
        </section>
        <section className="panel grid gap-5 md:grid-cols-3"><h2 className="text-xl md:col-span-3">Prices</h2>
          <Field name="price" label="Price (£)" value={pounds(p?.price)} required inputMode="decimal" />
          <Field name="salePrice" label="Sale price (£)" value={pounds(p?.salePrice)} inputMode="decimal" hint="Only if you really charged the full price first." />
          <Field name="costPrice" label="Cost price (£)" value={pounds(p?.costPrice)} inputMode="decimal" hint="Never shown to customers." />
        </section>
        <section className="panel grid gap-5 md:grid-cols-2"><h2 className="text-xl md:col-span-2">Details</h2>
          <Field name="specifications" label="Specifications" value={specs} area={5} hint="One per line, such as “Material: Wool blend”." />
          <Field name="shippingInfo" label="Delivery note" value={p?.shippingInfo} area={5} />
          <Field name="seoTitle" label="Search title" value={p?.seoTitle} maxLength={70} /><Field name="seoDescription" label="Search description" value={p?.seoDescription} maxLength={170} />
          <details className="md:col-span-2"><summary className="label">Related products ({p?.related.length ?? 0})</summary><div className="grid max-h-60 gap-2 overflow-y-auto border border-line p-3 md:grid-cols-2">{others.map((o) => <label key={o.id} className="flex gap-2 text-sm"><input type="checkbox" name="related" value={o.id} defaultChecked={p?.related.some((r) => r.id === o.id)} className="accent-bottle" />{o.name}</label>)}</div></details>
          <div className="md:col-span-2"><Field name="adminNotes" label="Private notes" value={p?.adminNotes} area={3} /></div>
        </section>
      </ProductForm>
      {p && <div className="mt-12 border-t border-line pt-6"><ActionForm action={deleteProduct} submit="Delete product" buttonClass="btn btn-sm btn-danger" confirm={`Delete “${p.name}” for good? Past orders keep their record of it. To hide it instead, archive it.`}><input type="hidden" name="id" value={p.id} /></ActionForm></div>}
    </div>
  );
}
