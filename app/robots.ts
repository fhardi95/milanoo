import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Private pages use noindex instead of a block here, so crawlers can see the instruction.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin'] }], sitemap: `${SITE_URL}/sitemap.xml` };
}
