import type { MetadataRoute } from 'next';
import { getCatalogue } from '@/lib/catalogue-server';
import { availableLandings, landingPath } from '@/lib/search-metadata';
import { finishHref } from '@/lib/catalogue';
import {buyingGuides,guidePublicationDate} from '@/data/buying-guides';
import {guideHref} from '@/lib/guide-links';

export const dynamic = 'force-dynamic';

const publicUrl=(path:string)=>new URL(path,'https://diamondmilano.com').href;

function modificationDate(value:unknown):string|undefined {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))return;
  const time=Date.parse(value);
  return Number.isFinite(time)&&time<=Date.now()?new Date(time).toISOString():undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalogue();
  const entries=new Map<string,MetadataRoute.Sitemap[number]>();
  for(const guide of buyingGuides){
    const languages={'en-KW':publicUrl(guideHref(guide.slug)),'ar-KW':publicUrl(guideHref(guide.slug,true)),'x-default':publicUrl(guideHref(guide.slug))};
    for(const url of [languages['en-KW'],languages['ar-KW']])entries.set(url,{url,alternates:{languages},lastModified:guidePublicationDate});
  }
  const paths = new Set(['/','/ar', '/our-story', '/contact', '/delivery', '/returns', '/warranty', '/privacy', '/terms', '/magazine', '/shopping-in-kuwait', '/gallery']);
  const homeLanguages={'en-KW':publicUrl('/'),'ar-KW':publicUrl('/ar'),'x-default':publicUrl('/')};
  for(const url of [homeLanguages['en-KW'],homeLanguages['ar-KW']])entries.set(url,{url,alternates:{languages:homeLanguages},lastModified:'2026-12-17'});
  paths.delete('/');paths.delete('/ar');
  for (const landing of availableLandings(products)) paths.add(landingPath(landing));
  for (const watch of products) {
    if (watch.published === false) continue;
    // The current catalogue has no edit timestamps. Omit unknown dates rather
    // than reporting the request/build time as a product-content change.
    const dated=watch as typeof watch&{updatedAt?:unknown;updated_at?:unknown};
    const lastModified=modificationDate(dated.updatedAt??dated.updated_at);
    watch.variants.forEach((variant, index) => {
      if (variant.active !== false) {
        paths.add('/magazine/' + watch.slug);
        const english=publicUrl(finishHref(watch,index));
        const languages={'en-KW':english,'ar-KW':publicUrl(finishHref(watch,index,true)),'x-default':english};
        for (const url of [languages['en-KW'], languages['ar-KW']]) {
          entries.set(url,{url,alternates:{languages},...(lastModified?{lastModified}:{})});
        }
      }
    });
  }
  return [...Array.from(paths,path=>({url:publicUrl(path)})),...entries.values()];
}
