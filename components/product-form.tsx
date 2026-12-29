'use client';

import { useState } from 'react';
import { saveProduct, uploadImage } from '@/actions/admin';
import { ActionForm } from './action-form';

type Variant = { id?: string; sku: string; size: string; colour: string; quantity: number; was: number; lowStockThreshold: number };
type Img = { url: string; alt: string };

/** Images and variants are edited as lists and posted as JSON, which the server validates. */
export function ProductForm({ id, images: initialImages, variants: initialVariants, children }: { id?: string; images: Img[]; variants: Variant[]; children: React.ReactNode }) {
  const [images, setImages] = useState(initialImages);
  const [variants, setVariants] = useState(initialVariants);
  const [note, setNote] = useState('');
  const setV = (i: number, patch: Partial<Variant>) => setVariants(variants.map((v, n) => (n === i ? { ...v, ...patch } : v)));
  const setI = (i: number, patch: Partial<Img>) => setImages(images.map((v, n) => (n === i ? { ...v, ...patch } : v)));

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setNote('Uploading…');
    const form = new FormData();
    form.set('file', file);
    try {
      const r = await uploadImage(form);
      if ('url' in r) { setImages((x) => [...x, { url: r.url, alt: '' }]); setNote('Uploaded. Add a description, then save.'); } else setNote(r.error);
    } catch { setNote('The upload failed. Images must be under 4 MB.'); }
  }

  return (
    <ActionForm action={saveProduct} submit={id ? 'Save product' : 'Create product'} className="space-y-6">
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      {children}
      <section className="panel">
        <h2 className="mb-4 text-xl">Images</h2>
        <ul className="space-y-3">{images.map((img, i) => (
          <li key={i} className="flex flex-wrap items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- small admin preview */}
            {img.url ? <img src={img.url} alt="" className="h-20 w-15 bg-mist object-cover" /> : <span className="h-20 w-15 bg-mist" />}
            <input aria-label={`Image ${i + 1} address`} className="field flex-1 basis-60" value={img.url} placeholder="https://…" onChange={(e) => setI(i, { url: e.target.value })} />
            <input aria-label={`Image ${i + 1} description`} className="field flex-1 basis-60" value={img.alt} placeholder="Describe the image" onChange={(e) => setI(i, { alt: e.target.value })} />
            {i > 0 && <button type="button" className="link text-sm" onClick={() => setImages([images[i], ...images.filter((_, n) => n !== i)])}>Make main</button>}
            <button type="button" className="link text-sm" onClick={() => setImages(images.filter((_, n) => n !== i))}>Remove</button>
          </li>))}</ul>
        <div className="mt-4 flex flex-wrap items-center gap-4"><label className="btn btn-line btn-sm cursor-pointer">Upload image<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} /></label><button type="button" className="link text-sm" onClick={() => setImages([...images, { url: '', alt: '' }])}>Add by address</button><span role="status" className="text-sm">{note}</span></div>
      </section>
      <section className="panel overflow-x-auto">
        <h2 className="mb-4 text-xl">Variants and stock</h2>
        <table className="table min-w-2xl"><thead><tr><th>SKU</th><th>Colour</th><th>Size</th><th>Stock</th><th>Low-stock alert at</th><th /></tr></thead><tbody>{variants.map((v, i) => (
          <tr key={v.id ?? `new${i}`}>
            {(['sku', 'colour', 'size'] as const).map((k) => <td key={k}><input aria-label={`${k}, variant ${i + 1}`} className="field" value={v[k]} onChange={(e) => setV(i, { [k]: e.target.value })} /></td>)}
            {(['quantity', 'lowStockThreshold'] as const).map((k) => <td key={k}><input aria-label={`${k === 'quantity' ? 'Stock' : 'Low-stock level'}, variant ${i + 1}`} type="number" min={0} className="field w-24" value={v[k]} onChange={(e) => setV(i, { [k]: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })} /></td>)}
            <td><button type="button" className="link" onClick={() => setVariants(variants.filter((_, n) => n !== i))}>Remove</button></td>
          </tr>))}</tbody></table>
        <button type="button" className="btn btn-line btn-sm mt-4" onClick={() => setVariants([...variants, { sku: '', size: '', colour: variants[0]?.colour ?? '', quantity: 0, was: 0, lowStockThreshold: 3 }])}>Add variant</button>
      </section>
    </ActionForm>
  );
}
