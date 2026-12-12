import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/search-metadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/__media/'] },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
