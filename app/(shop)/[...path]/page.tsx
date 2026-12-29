import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Markdown from 'react-markdown';
import { Breadcrumbs, PageTitle } from '@/components/shop';
import { DOCS } from '@/lib/docs';
import { findRedirect } from '@/lib/redirects';
import { getSettings, getShippingMethods } from '@/lib/settings';

type Props = { params: Promise<{ path: string[] }> };
const find = async (params: Props['params']) => { const path = (await params).path.join('/'); return { path, doc: Object.hasOwn(DOCS, path) ? DOCS[path] : undefined }; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { path, doc } = await find(params);
  if (!doc) return {};
  const hold = doc.legal && !(await getSettings()).legalReviewed;
  return { title: doc.title, description: doc.description, alternates: { canonical: `/${path}` }, ...(hold && { robots: { index: false, follow: true } }) };
}

/** Policy and help pages, then managed redirects, then 404. */
export default async function DocPage({ params }: Props) {
  const { path, doc } = await find(params);
  if (!doc) {
    const to = await findRedirect(`/${path}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const [settings, shipping] = await Promise.all([getSettings(), getShippingMethods()]);
  return (
    <>
      <Breadcrumbs trail={[{ name: doc.title, href: `/${path}` }]} />
      <PageTitle title={doc.title}>{doc.description}</PageTitle>
      <div className="wrap pb-24">
        {doc.legal && !settings.legalReviewed && <p className="mb-8 max-w-[68ch] border-l-4 border-oxblood bg-mist p-4">Draft awaiting review by the business owner. Items in [square brackets] still need confirming.</p>}
        <div className="prose-doc"><Markdown>{doc.body(settings, shipping)}</Markdown></div>
      </div>
    </>
  );
}
