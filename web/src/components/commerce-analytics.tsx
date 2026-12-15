'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {useShop} from './shop';
import {analyticsClient,cleanAnalyticsPath,commerceEventName,commercePayload,emitCommerceEvent,measurementId,privacyBlocked,readMarketingConsent,saveMarketingConsent,selection,type CommerceSelection,type Consent} from '@/lib/commerce-events';
import type {Variant,Watch} from '@/lib/catalogue';
import './commerce-analytics.css';

export function CommerceAnalytics({ga4Id}:{ga4Id?:string}){
 const id=measurementId(ga4Id);return id?<ConfiguredAnalytics id={id}/>:null;
}
function ConfiguredAnalytics({id}:{id:string}){
 const {ready,cart,catalog,t}=useShop(),pathname=usePathname();
 const [consent,setConsent]=useState<Consent>(null),[settings,setSettings]=useState(false),[blocked,setBlocked]=useState(false);
 const cartBefore=useRef<CommerceSelection[]|null>(null),lastRoute=useRef(''),seen=useRef(new Set<string>()),consentRef=useRef<Consent>(null);
 useEffect(()=>{
  const sync=(event?:Event)=>{const choice=readMarketingConsent(event?.type==='storage'||event?.type==='focus');consentRef.current=choice;setConsent(choice);setBlocked(privacyBlocked());if(choice==='granted'&&cleanAnalyticsPath(pathname))analyticsClient(id).activate();else analyticsClient(id).revoke()};
  sync();window.addEventListener('dm:analytics-consent',sync);window.addEventListener('storage',sync);window.addEventListener('focus',sync);
  const receive=(event:Event)=>{
   if(consentRef.current!=='granted'||privacyBlocked())return;
   const detail=commercePayload((event as CustomEvent).detail,catalog);if(!detail||seen.current.has(detail.id))return;
   seen.current.add(detail.id);if(seen.current.size>200)seen.current.delete(seen.current.values().next().value!);
   analyticsClient(id).send(detail.name,detail.params);
  };
  const share=(event:Event)=>{
   const detail=(event as CustomEvent).detail;if(!detail||typeof detail.sku!=='string')return;
   emitCommerceEvent('share',[{sku:detail.sku,quantity:1}],detail.method);
  };
  window.addEventListener(commerceEventName,receive);window.addEventListener('dm:product-share',share);
  return()=>{window.removeEventListener('dm:analytics-consent',sync);window.removeEventListener('storage',sync);window.removeEventListener('focus',sync);window.removeEventListener(commerceEventName,receive);window.removeEventListener('dm:product-share',share)};
 },[id,catalog,pathname]);
 useEffect(()=>{
  if(!ready)return;
  const next=cart.flatMap(line=>{const watch=catalog.products.find(p=>p.id===line.productId),variant=watch?.variants[line.variant],item=watch&&variant?selection(watch,variant,line.quantity):undefined;return item?[item]:[]});
  const previous=cartBefore.current;cartBefore.current=next;if(!previous||consent!=='granted')return;
  for(const [name,from,to] of [['add_to_cart',next,previous],['remove_from_cart',previous,next]] as const){
   const delta=from.flatMap(item=>{const quantity=item.quantity-(to.find(row=>row.sku===item.sku)?.quantity||0);return quantity>0?[{sku:item.sku,quantity}]:[]});
   if(delta.length)emitCommerceEvent(name,delta);
  }
 },[cart,catalog,consent,ready]);
 useEffect(()=>{
  if(consent!=='granted'){lastRoute.current='';return}
  if(!ready||!cleanAnalyticsPath(pathname)||lastRoute.current===pathname)return;
  lastRoute.current=pathname;analyticsClient(id).send('page_view',{});
  if(pathname==='/cart'||pathname==='/checkout'){
   const items=cart.flatMap(line=>{const watch=catalog.products.find(p=>p.id===line.productId),variant=watch?.variants[line.variant],item=watch&&variant?selection(watch,variant,line.quantity):undefined;return item?[item]:[]});
   if(items.length)emitCommerceEvent(pathname==='/cart'?'view_cart':'begin_checkout',items);
  }
 },[consent,ready,pathname,cart,catalog,id]);
 const choose=(choice:'granted'|'denied')=>{saveMarketingConsent(choice);consentRef.current=privacyBlocked()?'denied':choice;setConsent(consentRef.current);setSettings(false)};
 const open=consent===null||settings;
 return <aside className="commerce-privacy" aria-label={t('Analytics privacy','خصوصية الإحصاءات')}>
  {open?<section className="commerce-consent" role="region" aria-label={t('Optional analytics choice','اختيار الإحصاءات الاختيارية')}>
   <h2>{t('Your privacy choices','خيارات الخصوصية')}</h2>
   <p>{blocked?t('Your browser privacy preference keeps optional analytics off.','تُبقي تفضيلات الخصوصية في متصفحك الإحصاءات الاختيارية معطّلة.'):t('May we use optional Google Analytics to understand watch views and shopping activity? Contact details and search text are excluded.','هل تسمح باستخدام إحصاءات Google الاختيارية لفهم مشاهدة الساعات والتسوّق؟ لا نُرسل بيانات التواصل أو نصوص البحث.')}</p>
   <div>{!blocked&&<button type="button" className="button" onClick={()=>choose('granted')}>{t('Allow analytics','السماح بالإحصاءات')}</button>}<button type="button" className="button button-outline" onClick={()=>choose('denied')}>{t('Essential only','الأساسية فقط')}</button><Link className="text-link" href="/privacy">{t('Privacy notice','إشعار الخصوصية')}</Link></div>
  </section>:<button type="button" className="commerce-privacy-control" onClick={()=>setSettings(true)}>{t('Privacy settings','إعدادات الخصوصية')}</button>}
 </aside>;
}

export function ProductViewAnalytics({watch,variant}:{watch:Watch;variant:Variant}){
 const {ready}=useShop(),last=useRef('');
 useEffect(()=>{
  if(!ready)return;const item=selection(watch,variant);if(!item)return;
  let frame=0;
  const emit=()=>{
   cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const key=item.sku+':'+readMarketingConsent();if(last.current===key)return;last.current=key;emitCommerceEvent('view_item',[item])});
  };
  const consent=(event:Event)=>{if(readMarketingConsent(event.type==='storage')==='granted')emit();else last.current=''};
  emit();window.addEventListener('dm:analytics-consent',consent);window.addEventListener('storage',consent);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('dm:analytics-consent',consent);window.removeEventListener('storage',consent)};
 },[ready,watch,variant]);
 return null;
}
