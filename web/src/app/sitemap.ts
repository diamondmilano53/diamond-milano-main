import type { MetadataRoute } from 'next';
import { getCatalogue } from '@/lib/catalogue-server';
import { absoluteUrl, availableLandings, landingPath, finishLanguages } from '@/lib/search-metadata';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalogue();
  const finishes: MetadataRoute.Sitemap = [];
  const paths = new Set(['/', '/our-story', '/contact', '/delivery', '/returns', '/warranty', '/privacy', '/terms', '/magazine', '/shopping-in-kuwait', '/gallery']);
  for (const landing of availableLandings(products)) paths.add(landingPath(landing));
  for (const watch of products) {
    if (watch.published === false) continue;
    watch.variants.forEach((variant, index) => {
      if (variant.active !== false) {
        paths.add('/magazine/' + watch.slug);
        const languages = finishLanguages(watch, index);
        for (const url of [languages['en-KW'], languages['ar-KW']]) {
          finishes.push({ url, alternates: { languages } });
        }
      }
    });
  }
  return [...Array.from(paths, path => ({ url: absoluteUrl(path) })), ...finishes];
}
