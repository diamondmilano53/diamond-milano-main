import {timingSafeEqual} from 'node:crypto';
export const catalogueSnapshotKey='private/storefront/catalogue-v1.json';
const pick=(value,keys)=>Object.fromEntries(keys.filter(key=>Object.hasOwn(value||{},key)).map(key=>[key,value[key]]));
const productKeys=['id','nativeId','slug','sku','name','nameAr','description','category','published','stockStatus','variants','modelImage','collection','styleCategories','featured','isNew','caseDescription','bandDescription','specs','brand','finish','tone'];
const variantKeys=['sku','dial','gender','alsoUnisex','brand','edition','wristImage','dialColour','specifications','images','active','price','stock','nativeId','aplus','modelName'];
// This projection can contain published shopping information only. Inactive
// positions stay as redacted placeholders so saved variant indexes never shift.
export function publicProjection(value){
 if(!Array.isArray(value?.products)||!value.images||!value.details||!value.settings)throw Error('Invalid public catalogue');
 const settings=pick(value.settings,['brand','country','currency','phone','phoneDisplay','whatsapp','whatsappDisplay','content','analyticsEnabled','whatsappAlternates']);
 settings.content=pick(settings.content,['heroImage','bannerImage','heroTitle','heroAccent','heroCopy','storyCopy']);
 const keys=new Set(['120',settings.content.heroImage,settings.content.bannerImage]);
 const ids=new Set(),skus=new Set();
 const products=value.products.filter(p=>p.published===true).map(p=>{
  if(typeof p.id!=='string'||typeof p.slug!=='string'||!Array.isArray(p.variants)||ids.has(p.id))throw Error('Invalid public watch');ids.add(p.id);
  const product=pick(p,productKeys);keys.add(p.modelImage||'model-'+p.id);
  product.variants=p.variants.map(v=>{
   if(v.active===false)return {active:false,sku:'',dial:['',''],images:[],stock:0,price:null};
   if(typeof v.sku!=='string'||!v.sku||skus.has(v.sku)||!Array.isArray(v.images))throw Error('Invalid public finish');skus.add(v.sku);
   const variant=pick(v,variantKeys);for(const key of v.images)keys.add(key);keys.add(v.wristImage);
   if(v.aplus){variant.aplus=pick(v.aplus,['headline','description','dialImage','braceletImage','backImage','bannerImage','detailImage','dialCrop','braceletCrop']);for(const field of ['dialImage','braceletImage','backImage','bannerImage','detailImage'])keys.add(v.aplus[field]);}
   return variant;
  });
  return product;
 }).filter(p=>p.variants.some(v=>v.active!==false));
 const images=Object.fromEntries(Object.entries(value.images).filter(([key,url])=>keys.has(key)&&typeof url==='string'));
 const details=Object.fromEntries(Object.keys(images).filter(key=>value.details[key]).map(key=>[key,pick(value.details[key],['width','height','view','cardImage','caption','dialCrop','braceletCrop'])]));
 return {products,images,details,settings};
}
export async function readPublishedCatalogue(bucket){
 if(!bucket)return null;
 const object=await bucket.get(catalogueSnapshotKey);if(!object)return null;
 const snapshot=await object.json();
 if(snapshot.version!==1||!Number.isSafeInteger(snapshot.revision)||!Array.isArray(snapshot.catalogue?.products))throw Error('Invalid published catalogue');
 return {catalogue:snapshot.catalogue,revision:snapshot.revision,etag:object.httpEtag};
}
export async function publishedCatalogueResponse(request,bucket){
 const snapshot=await readPublishedCatalogue(bucket);if(!snapshot)return null;
 const headers={'Cache-Control':'no-store','X-Catalogue-Source':'published','X-Catalogue-Revision':String(snapshot.revision),'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
 if(snapshot.etag)headers.ETag=snapshot.etag;
 let body=JSON.stringify(snapshot.catalogue);
 if(new URL(request.url).pathname.endsWith('/catalogue.js')){
  const {settings:store,...catalogue}=snapshot.catalogue,editorial={};for(const p of catalogue.products)if(p.modelImage)editorial['model-'+p.id]=catalogue.images[p.modelImage];
  body='Object.assign(window.dmAssets,'+JSON.stringify({catalogue,store,backend:true})+');Object.assign(window.dmAssets.editorial,'+JSON.stringify(editorial)+');';headers['Content-Type']='application/javascript; charset=utf-8';
 }
 return new Response(request.method==='HEAD'?null:body,{headers});
}
export async function publishCatalogueResponse(request,env){
 if(!env.R2_GATEWAY_SECRET||!env.WATCH_IMAGES)return new Response(null,{status:503});
 const supplied=new TextEncoder().encode(request.headers.get('Authorization')||''),expected=new TextEncoder().encode('Bearer '+env.R2_GATEWAY_SECRET);
 if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return new Response(null,{status:403});
 if(request.method!=='PUT')return new Response(null,{status:405,headers:{Allow:'PUT'}});
 if(Number(request.headers.get('Content-Length'))>4*1024*1024)return new Response(null,{status:413});
 const bytes=await request.arrayBuffer();if(bytes.byteLength>4*1024*1024)return new Response(null,{status:413});
 let input,catalogue;
 try{input=JSON.parse(new TextDecoder().decode(bytes));if(input.version!==1||!Number.isSafeInteger(input.revision)||input.revision<1||!Number.isFinite(Date.parse(input.publishedAt)))throw Error();catalogue=publicProjection(input.catalogue)}catch{return new Response(null,{status:400})}
 const snapshot=JSON.stringify({version:1,revision:input.revision,publishedAt:input.publishedAt,catalogue});
 for(let attempt=0;attempt<4;attempt++){
  const current=await env.WATCH_IMAGES.get(catalogueSnapshotKey);
  if(current){const old=await current.json();if(old.revision>input.revision)return new Response(null,{status:409});if(old.revision===input.revision){if(JSON.stringify(old)!==snapshot)return new Response(null,{status:409});return Response.json({revision:input.revision},{headers:{'Cache-Control':'no-store'}})}}
  const result=await env.WATCH_IMAGES.put(catalogueSnapshotKey,snapshot,{onlyIf:current?{etagMatches:current.etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
  if(result)return Response.json({revision:input.revision},{headers:{'Cache-Control':'no-store'}});
 }
 return new Response(null,{status:409});
}
