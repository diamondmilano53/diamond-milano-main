import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent:'*',
      allow:['/','/_next/','/catalogue/','/editorial/','/media/','/films/','/llms.txt'],
      disallow:['/admin','/api/','/__media/'],
    },
    // Customer utility pages and search results serve their own noindex tags.
    // They remain crawlable so crawlers can read those tags. SKU URLs stay open.
    sitemap:'https://diamondmilano.com/sitemap.xml',
  };
}
