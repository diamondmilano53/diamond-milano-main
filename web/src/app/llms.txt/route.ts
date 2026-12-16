import {getCatalogue} from '@/lib/catalogue-server';
import {finishHref,productTitle} from '@/lib/catalogue';
import {availableLandings,landingPath} from '@/lib/search-metadata';
import store from '@/data/store-identity.json';
import {buyingGuides} from '@/data/buying-guides';
import {guideHref} from '@/lib/guide-links';

export const dynamic='force-dynamic';
const publicUrl=(path:string)=>new URL(path,'https://diamondmilano.com').href;
const text=(value:string)=>value.replace(/[\r\n]+/g,' ').replace(/([\\`*_[\]<>])/g,'\\$1').trim();

export async function GET(){
 const {products}=await getCatalogue();
 const lines=[
  '# Diamond Milano',
  '',
  '> Watch storefront serving Kuwait, with English and Arabic product pages and prices in Kuwaiti dinars (KWD).',
  '',
  text(store.address[0])+'.',
  'The shop is open 24 hours a day, every day. Delivery timing is arranged with the team; this does not promise 24-hour delivery.',
  '',
  'Choose an exact finish by SKU. The store saves the order request before opening WhatsApp. The customer sends the message, and the store confirms availability, the final total, delivery and payment. Delivery is free across Kuwait.',
  '',
  'Product names and photographs do not establish technical specifications, manufacturer affiliation or warranty coverage. Use verified details on the selected finish page, or ask the store when information is not listed.',
  '',
  '## Shopping',
  '- [English storefront]('+publicUrl('/')+') · [متجر الساعات بالعربية]('+publicUrl('/ar')+')',
  ...availableLandings(products).map(landing=>'- ['+text(landing.title)+']('+publicUrl(landingPath(landing))+')'),
  '',
  '## Store and customer information',
  ...[
   ['/our-story','About Diamond Milano'],
   ['/contact','Contact the store'],
   ['/shopping-in-kuwait','Shopping in Kuwait / دليل شراء الساعات في الكويت'],
   ['/delivery','Ordering and free Kuwait delivery'],
   ['/returns','Returns and exchanges'],
   ['/warranty','Warranty information'],
   ['/gallery','Watch gallery'],
   ['/privacy','Privacy'],
   ['/terms','Terms'],
   ['/sitemap.xml','Sitemap of public pages and every active English and Arabic finish'],
  ].map(([path,label])=>'- ['+label+']('+publicUrl(path)+')'),
  '',
  '## Models and exact finishes',
  '',
  'Each SKU below identifies one selected finish. Its English and Arabic links open the same watch and finish. Use those pages for current prices and availability.',
 ];
 const modelHeading=lines.indexOf('## Models and exact finishes');
 lines.splice(modelHeading,0,'## Watch buying guides',...buyingGuides.map(guide=>'- ['+text(guide.title[0])+']('+publicUrl(guideHref(guide.slug))+') · ['+text(guide.title[1])+']('+publicUrl(guideHref(guide.slug,true))+')'),'');
 for(const watch of products){
  if(watch.published===false)continue;
  const variants=watch.variants.map((variant,index)=>({variant,index})).filter(({variant})=>variant.active!==false);
  if(!variants.length)continue;
  lines.push('', '### '+text(productTitle(watch,variants[0].variant))+' · '+text(watch.sku));
  for(const {variant,index} of variants){
   lines.push('- ['+text(variant.sku+' · '+variant.dial[0])+']('+publicUrl(finishHref(watch,index))+') · [العربية — '+text(variant.dial[1])+']('+publicUrl(finishHref(watch,index,true))+')');
  }
 }
 return new Response(lines.join('\n')+'\n',{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}
