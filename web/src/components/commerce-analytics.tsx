'use client';
import {isHomePath} from '@/lib/homepage';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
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
 const [consent,setConsent]=useState<Consent>(null),[settings,setSettings]=useState(false),[blocked,setBlocked]=useState(false),[preferencesReady,setPreferencesReady]=useState(false),[mount,setMount]=useState<HTMLElement|null>(null);
 const notice=useRef<HTMLElement>(null);
 const cartBefore=useRef<CommerceSelection[]|null>(null),lastRoute=useRef(''),seen=useRef(new Set<string>()),consentRef=useRef<Consent>(null);
 useEffect(()=>{
  const sync=(event?:Event)=>{const choice=readMarketingConsent(event?.type==='storage'||event?.type==='focus');consentRef.current=choice;setConsent(choice);setBlocked(privacyBlocked());setPreferencesReady(true);if(choice==='granted'&&cleanAnalyticsPath(pathname))analyticsClient(id).activate();else analyticsClient(id).revoke()};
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
  const defaultMount=()=>document.getElementById(isHomePath(pathname)?'cookie-preferences-home':'cookie-preferences-default');
  const sync=()=>{setMount(defaultMount());setSettings(false)};sync();
  const reopen=()=>{setMount(document.getElementById('cookie-preferences-footer')||defaultMount());setSettings(true)};
  window.addEventListener('dm:cookie-settings',reopen);return()=>window.removeEventListener('dm:cookie-settings',reopen);
 },[pathname]);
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
 const open=preferencesReady&&(consent===null||settings);
 useEffect(()=>{const frame=requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));if(open&&settings){notice.current?.scrollIntoView({block:'center'});notice.current?.focus({preventScroll:true})}});return()=>cancelAnimationFrame(frame)},[open,settings,mount]);
 return open&&mount?createPortal(<aside className="commerce-privacy" aria-label={t('Cookie preferences','تفضيلات ملفات تعريف الارتباط')} onPointerDownCapture={event=>{
  // Let keyboard focus scroll normally; keep pointer targets still until click.
  if(event.button===0&&event.target instanceof Element&&event.target.closest('button,a'))event.preventDefault();
 }}>
  <section id="cookie-preferences" ref={notice} tabIndex={-1} className="commerce-consent" role="region" aria-label={t('Cookie preferences','تفضيلات ملفات تعريف الارتباط')}>
   <div className="commerce-consent-copy"><h2 id="cookie-preferences-title">{t('Cookie preferences','تفضيلات ملفات تعريف الارتباط')}</h2><p>{blocked?t('Your browser keeps optional analytics cookies off.','تُبقي تفضيلات متصفحك الإحصاءات الاختيارية معطّلة.'):t('Optional analytics cookies help us improve the store.','تساعدنا ملفات الإحصاءات الاختيارية على تحسين المتجر.')}{' '}<Link href="/privacy">{t('Privacy notice','إشعار الخصوصية')}</Link></p></div>
   <div className="commerce-consent-actions"><button type="button" className="button button-outline" disabled={blocked} onClick={()=>choose('granted')}>{t('Accept analytics','قبول الإحصاءات')}</button><button type="button" className="button button-outline" onClick={()=>choose('denied')}>{t('Reject optional cookies','رفض الملفات الاختيارية')}</button></div>
  </section>
 </aside>,mount):null;
}

export function CookieSettingsLink(){
 const {ready,t}=useShop();return ready?<a className="cookie-settings-link" href="#cookie-preferences" aria-controls="cookie-preferences" onPointerDown={event=>{if(event.button===0)event.preventDefault()}} onClick={event=>{event.preventDefault();window.dispatchEvent(new Event('dm:cookie-settings'))}}>{t('Cookie settings','إعدادات ملفات تعريف الارتباط')}</a>:null;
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
