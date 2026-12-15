import type {Catalog,Variant,Watch} from './catalogue';

export const commerceEventName='dm:commerce';
export const marketingConsentKey='dm.analytics-consent.v1';
export const campaignStorageKey='dm.analytics-campaign.v1';
export type CommerceEvent='view_item'|'add_to_cart'|'remove_from_cart'|'view_cart'|'begin_checkout'|'share';
export type CommerceSelection={sku:string;quantity:number};
export type CommerceDetail={id:string;name:CommerceEvent;items:CommerceSelection[];method?:string};
export type AnalyticsItem={item_id:string;quantity:number;price?:number};
export type Consent='granted'|'denied'|null;
const events=new Set<CommerceEvent>(['view_item','add_to_cart','remove_from_cart','view_cart','begin_checkout','share']);
const methods=new Set(['native','whatsapp','facebook','x','email','copy']);
const campaignKeys=['utm_source','utm_medium','utm_campaign','utm_term','utm_content'] as const;
type Campaign=Partial<Record<typeof campaignKeys[number],string>>;
type TagWindow=Window & {dataLayer?:unknown[];gtag?:(...args:unknown[])=>void};
let memoryConsent:Consent|undefined;

export function measurementId(value?:string){const id=value?.trim().toUpperCase()||'';return /^G-[A-Z0-9]{5,20}$/.test(id)?id:''}
export function privacyBlocked(){return navigator.doNotTrack==='1'||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true}
export function readMarketingConsent(refresh=false):Consent{
 if(privacyBlocked())return 'denied';
 if(!refresh&&memoryConsent!==undefined)return memoryConsent;
 try{const value=localStorage.getItem(marketingConsentKey);if(refresh)memoryConsent=undefined;return value==='granted'||value==='denied'?value:null}catch{return memoryConsent??null}
}
export function saveMarketingConsent(value:Exclude<Consent,null>){
 memoryConsent=value;
 try{localStorage.setItem(marketingConsentKey,value)}catch{/* The current page still applies the choice. */}
 if(value==='denied')try{sessionStorage.removeItem(campaignStorageKey)}catch{}
 window.dispatchEvent(new Event('dm:analytics-consent'));
}
export function cleanAnalyticsPath(pathname:string){
 return /^\/(?:|collection|cart|checkout|wishlist|compare|gallery|our-story|contact|delivery|returns|warranty|privacy|terms|shopping-in-kuwait|magazine(?:\/[a-z0-9-]+)?|(?:ar\/)?watches\/[a-z0-9-]+)$/.test(pathname)?pathname:'';
}
export function cleanAnalyticsUrl(){return location.origin+cleanAnalyticsPath(location.pathname)}
function campaignValue(value:unknown){
 return typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9 _.\-]{0,63}$/.test(value)&&!/\d{7,}/.test(value)?value:undefined;
}
export function captureCampaign():Campaign{
 if(readMarketingConsent()!=='granted')return {};
 const values:Campaign={};
 try{
  const previous=JSON.parse(sessionStorage.getItem(campaignStorageKey)||'{}');
  for(const key of campaignKeys){const value=campaignValue(previous[key]);if(value)values[key]=value}
  const query=new URLSearchParams(location.search);
  for(const key of campaignKeys){const value=campaignValue(query.get(key));if(value)values[key]=value}
  if(Object.keys(values).length)sessionStorage.setItem(campaignStorageKey,JSON.stringify(values));
 }catch{/* Campaign data is optional and never blocks shopping. */}
 return values;
}
export function campaignParameters(){
 const campaign=captureCampaign();
 return Object.fromEntries(Object.entries(campaign).map(([key,value])=>[key==='utm_campaign'?'campaign_name':key.replace('utm_','campaign_'),value]));
}
export function selection(watch:Watch,variant:Variant,quantity=1):CommerceSelection|undefined{
 return watch.published!==false&&variant.active!==false&&/^[A-Z0-9][A-Z0-9_-]{1,39}$/i.test(variant.sku)&&Number.isInteger(quantity)&&quantity>0&&quantity<=99?{sku:variant.sku,quantity}:undefined;
}
export function emitCommerceEvent(name:CommerceEvent,items:CommerceSelection[],method?:string){
 if(typeof window==='undefined'||!events.has(name)||!items.length||name==='share'&&!methods.has(method||''))return;
 const safe=items.slice(0,50).filter(item=>item&&typeof item.sku==='string'&&/^[A-Z0-9][A-Z0-9_-]{1,39}$/i.test(item.sku)&&Number.isInteger(item.quantity)&&item.quantity>0&&item.quantity<=99).map(item=>({sku:item.sku,quantity:item.quantity}));
 if(!safe.length)return;
 window.dispatchEvent(new CustomEvent<CommerceDetail>(commerceEventName,{detail:{id:crypto.randomUUID(),name,items:safe,...(methods.has(method||'')?{method}: {})}}));
}
export function commercePayload(detail:unknown,catalog:Catalog){
 if(!detail||typeof detail!=='object')return;
 const raw=detail as Partial<CommerceDetail>;
 if(!events.has(raw.name as CommerceEvent)||typeof raw.id!=='string'||raw.id.length>80||!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>50)return;
 if(raw.name==='share'&&!methods.has(raw.method||''))return;
 const rows=catalog.products.filter(p=>p.published!==false).flatMap(p=>p.variants.filter(v=>v.active!==false));
 const items:AnalyticsItem[]=raw.items.flatMap(item=>{
  if(!item||typeof item.sku!=='string'||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>99)return [];
  const variant=rows.find(v=>v.sku===item.sku);if(!variant)return [];
  const value=variant.price==null?undefined:Number(variant.price),price=value!==undefined&&Number.isFinite(value)&&value>=0?Math.round(value*1000)/1000:undefined;
  return [{item_id:variant.sku,quantity:item.quantity,...(price===undefined?{}:{price})}];
 });
 if(!items.length)return;
 const priced=items.every(item=>item.price!==undefined),value=Math.round(items.reduce((sum,item)=>sum+(item.price||0)*item.quantity,0)*1000)/1000;
 return {id:raw.id,name:raw.name as CommerceEvent,params:{currency:'KWD',items,...(priced?{value}:{}),...(raw.name==='share'&&methods.has(raw.method||'')?{method:raw.method,content_type:'product',item_id:items[0].item_id}:{})}};
}

const clients=new Map<string,ReturnType<typeof createClient>>();
function createClient(id:string){
 let active=false;
 const win=window as TagWindow,disableKey='ga-disable-'+id;
 const disabled=()=>window as unknown as Record<string,unknown>;
 const tag=(...args:unknown[])=>win.gtag?.(...args);
 return {
  activate(){
   if(active||privacyBlocked()||readMarketingConsent()!=='granted'||!cleanAnalyticsPath(location.pathname))return;
   active=true;disabled()[disableKey]=false;
   win.dataLayer??=[];
   // The Google tag's documented queue uses an arguments object.
   // eslint-disable-next-line prefer-rest-params
   win.gtag??=function(){win.dataLayer?.push(arguments)};
   tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   tag('js',new Date());
   tag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   tag('config',id,{send_page_view:false,page_location:cleanAnalyticsUrl(),page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false,ignore_referrer:true});
   if(!document.getElementById('dm-ga4-script')){
    const script=document.createElement('script');script.id='dm-ga4-script';script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);document.head.append(script);
   }
  },
  revoke(){
   active=false;disabled()[disableKey]=true;
   try{sessionStorage.removeItem(campaignStorageKey)}catch{}
   tag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   document.getElementById('dm-ga4-script')?.remove();
  },
  send(name:CommerceEvent|'page_view',params:Record<string,unknown>){
   if(!active||privacyBlocked()||readMarketingConsent()!=='granted'||!cleanAnalyticsPath(location.pathname))return;
   tag('event',name,{...params,...campaignParameters(),send_to:id,page_location:cleanAnalyticsUrl(),page_referrer:''});
  }
 };
}
export function analyticsClient(id:string){if(!clients.has(id))clients.set(id,createClient(id));return clients.get(id)!}
