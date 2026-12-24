import 'server-only';
import {cache} from 'react';
import source from '@/data/products.json';
import type {Catalog,Watch,Detail} from './catalogue';
import {modernCatalogueImages} from './catalogue-images';
import {getCloudflareContext} from '@opennextjs/cloudflare';
import {connection} from 'next/server';
import {readPublishedCatalogue,type SnapshotBucket} from '../../catalogue-snapshot.mjs';
export const apiOrigin = process.env.RETAIL_API_ORIGIN || 'http://127.0.0.1:4194';
export const getCatalogue = cache(async (): Promise<Catalog> => {
  if (process.env.CATALOGUE_OFFLINE === 'true') {
    const raw = source as unknown as { products: Watch[]; images: Record<string, {file: string}>; details: Record<string, Detail> };
    const images = Object.fromEntries(Object.entries(raw.images).map(([key,value]) => [key, '/catalogue/' + value.file.split('/').at(-1)]));
    for (const product of raw.products) images['model-'+product.id] = '/editorial/model-'+product.id+'.webp';
    return modernCatalogueImages({ products: raw.products, images, details: raw.details });
  }
  // Production browsing reads the published Cloudflare object, independently of
  // Render's process. Local development keeps its isolated API data source.
  await connection();
  let bucket:SnapshotBucket|undefined;
  try{bucket=(getCloudflareContext().env as unknown as {WATCH_IMAGES?:SnapshotBucket}).WATCH_IMAGES}catch{}
  if(bucket){const published=await readPublishedCatalogue(bucket);if(published)return modernCatalogueImages(published.catalogue)}
  const response = await fetch(apiOrigin+'/api/storefront/catalogue', { cache: 'no-store' });
  if (!response.ok) throw new Error('The collection is temporarily unavailable. Please try again.');
  return modernCatalogueImages(await response.json());
});
