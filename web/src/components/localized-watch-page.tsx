import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { WatchDetail } from './watch-detail';
import { StructuredData } from './structured-data';
import { getCatalogue } from '@/lib/catalogue-server';
import { attributeLabel, brandLabel, collectionNames, editorialText, genderOf, productTitle, publicSlug, resolveFinish } from '@/lib/catalogue';
import { absoluteUrl, finishLanguages } from '@/lib/search-metadata';

export type WatchPageProps = { params: Promise<{ slug: string }>; searchParams: Promise<{ sku?: string; variant?: string }> };

async function selectedFinish({ params, searchParams }: WatchPageProps, arabic: boolean) {
  const [{ slug }, query, catalog] = await Promise.all([params, searchParams, getCatalogue()]);
  const watch = catalog.products.find(p => p.published !== false && (publicSlug(p) === slug || p.slug === slug));
  if (!watch) notFound();
  const index = resolveFinish(watch, query);
  const variant = watch.variants[index];
  if (!variant || variant.active === false) notFound();
  const languages = finishLanguages(watch, index);
  const url = languages[arabic ? 'ar-KW' : 'en-KW'];
  const brand = brandLabel(variant, arabic);
  const name = productTitle(watch, variant, arabic) + ' · ' + variant.dial[Number(arabic)];
  const disclosure = arabic ? 'تصميم مقلّد يُباع لدى دايموند ميلانو في الكويت.' : 'Replica design sold by Diamond Milano in Kuwait.';
  const description = disclosure + ' ' + editorialText(watch.description, arabic);
  const images = variant.images.flatMap(key => catalog.images[key] ? [absoluteUrl(catalog.images[key])] : []);
  return { watch, variant, index, languages, url, brand, name, description, images };
}

export async function watchMetadata(props: WatchPageProps, arabic: boolean): Promise<Metadata> {
  const { watch, variant, languages, url, brand, name, description, images } = await selectedFinish(props, arabic);
  const storeName = arabic ? 'دايموند ميلانو' : 'Diamond Milano';
  const modelName=productTitle(watch,variant,arabic)+(watch.sku==='DM-002'&&!arabic?' (JustDate)':'');
  const localName=arabic?'ساعة '+modelName+' في الكويت':modelName+' watch in Kuwait';
  const title = [localName,variant.dial[Number(arabic)], brand && brand !== storeName ? brand : '', storeName].filter(Boolean).join(' · ');
  return {
    title: { absolute: title }, description, alternates: { canonical: url, languages },
    openGraph: { title, description, url, locale: arabic ? 'ar_KW' : 'en_KW', alternateLocale: arabic ? 'en_KW' : 'ar_KW', images: images.slice(0, 1).map(image => ({ url: image, alt: name })) },
    twitter: { card: 'summary_large_image', title, description, images: images.slice(0, 1).map(image => ({ url: image, alt: name })) },
  };
}

export async function localizedWatchPage(props: WatchPageProps, arabic: boolean) {
  const { watch, variant, index, url, name, description, images } = await selectedFinish(props, arabic);
  const brand = brandLabel(variant);
  const outOfStock = watch.stockStatus === 'OUT_OF_STOCK' || variant.stock === 0;
  const inStock = variant.stock != null ? variant.stock > 0 : watch.stockStatus === 'IN_STOCK';
  const availability = outOfStock ? 'OutOfStock' : inStock ? 'InStock' : undefined;
  const priced = variant.price != null && /^\d+(?:\.\d{1,3})?$/.test(String(variant.price));
  const product = {
    '@context': 'https://schema.org', '@type': 'Product', '@id': url + '#product', url,
    name, description, sku: variant.sku,
    ...(images.length ? { image: images } : {}), ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
    ...(priced ? { offers: {
      '@type': 'Offer', url, price: Number(variant.price).toFixed(3), priceCurrency: 'KWD',
      seller: { '@id': absoluteUrl('/contact#store') },
      ...(availability ? { availability: 'https://schema.org/' + availability } : {}),
      shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'KW' }, shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'KWD' } },
    } } : {}),
  };
  const audience=genderOf(watch,variant),crumbs=[{name:arabic?'كل الساعات':'All watches',item:absoluteUrl('/collection')},...(audience!=='review'?[{name:attributeLabel(audience,arabic),item:absoluteUrl('/collection?gender='+audience)}]:[]),{name:collectionNames[watch.collection]?.[Number(arabic)]||watch.collection,item:absoluteUrl('/collection?collection='+encodeURIComponent(watch.collection))}];
  return <><StructuredData value={product}/><StructuredData value={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map((item,index)=>({'@type':'ListItem',position:index+1,...item}))}}/><WatchDetail key={watch.id} watch={watch} initialVariant={index}/></>;
}
