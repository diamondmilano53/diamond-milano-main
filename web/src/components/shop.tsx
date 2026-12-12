'use client';
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import storeIdentity from '@/data/store-identity.json';
import {finishKey,selectedFinishes,type Catalog} from '@/lib/catalogue';
export type CartLine = { productId: string; variant: number; quantity: number };
type State = { cart: CartLine[]; wishlist: string[]; compare: string[]; locale: 'en' | 'ar'; notice: string };
const subscribeReady=()=>()=>{};
const readySnapshot=()=>true;
const serverReadySnapshot=()=>false;
const initial: State = { cart: [], wishlist: [], compare: [], locale: 'en', notice: '' };
let current = initial, hydrated = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
function snapshot() {
  if (!hydrated && typeof window !== 'undefined') { hydrated = true; try { const saved = JSON.parse(localStorage.getItem('dm.shop.v2') || '{}');const validIds=(ids: unknown) => Array.isArray(ids)?[...new Set(ids.filter((id): id is string => typeof id === 'string'))].slice(0,1000):[];current={...initial,cart:Array.isArray(saved.cart)?saved.cart.filter((line:CartLine)=>typeof line.productId==='string'&&Number.isInteger(line.variant)&&line.variant>=0&&line.variant<200&&Number.isInteger(line.quantity)&&line.quantity>=1&&line.quantity<=99).slice(0,100):[],wishlist:validIds(saved.wishlist),compare:validIds(saved.compare).slice(0,4),locale:saved.locale==='ar'?'ar':'en'}; } catch {} }
  return current;
}
function update(next: Partial<State>) { current = {...snapshot(),...next}; try { localStorage.setItem('dm.shop.v2',JSON.stringify({cart:current.cart,wishlist:current.wishlist,compare:current.compare,locale:current.locale})); } catch {} emit(); }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const CatalogContext = createContext<Catalog | null>(null);
const LocaleContext = createContext<State['locale']>('en');
export function ShopProvider({catalog,children}:{catalog:Catalog;children:ReactNode}) {
  const state=useSyncExternalStore(subscribe,snapshot,()=>initial);
  const pathname=usePathname();
  const productLocale=pathname.startsWith('/ar/watches/')?'ar':pathname.startsWith('/watches/')?'en':null;
  const locale=productLocale??state.locale;
  const [latest,setLatest]=useState<{seed:Catalog;value:Catalog}|null>(null);
  const request=useRef<AbortController|null>(null);
  const currentCatalog=latest?.seed===catalog?latest.value:catalog;
  useEffect(()=>{
    if(productLocale && snapshot().locale!==productLocale) update({locale:productLocale});
  },[productLocale]);
  useEffect(()=>{
    async function refresh(){
      if(document.visibilityState!=='visible'||request.current)return;
      const controller=new AbortController();request.current=controller;
      try{
        const response=await fetch('/api/storefront/catalogue',{cache:'no-store',signal:controller.signal});
        if(!response.ok)return;
        const value=await response.json();
        if(Array.isArray(value.products)&&value.images&&value.details&&!controller.signal.aborted)setLatest({seed:catalog,value});
      }catch{/* Keep browsing with the last loaded catalogue if reconnecting fails. */}
      finally{if(request.current===controller)request.current=null}
    }
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);request.current?.abort();request.current=null};
  },[catalog]);
  return <LocaleContext.Provider value={locale}><CatalogContext.Provider value={currentCatalog}>
    <html lang={locale} dir={locale==='ar'?'rtl':'ltr'} className="gulf-mode" data-scroll-behavior="smooth" suppressHydrationWarning><body>
      <a href="#main" className="skip-link">{locale==='ar'?'انتقل إلى المحتوى':'Skip to content'}</a>
      {children}<div className="toast" role="status" aria-live="polite">{state.notice}</div>
    </body></html>
  </CatalogContext.Provider></LocaleContext.Provider>;
}
export function useShop(){const ready=useSyncExternalStore(subscribeReady,readySnapshot,serverReadySnapshot);const state=useSyncExternalStore(subscribe,snapshot,()=>initial);const catalog=useContext(CatalogContext);const locale=useContext(LocaleContext);if(!catalog)throw new Error('ShopProvider is required');const keys=(values:string[])=>selectedFinishes(catalog.products,values).map(({watch,index})=>finishKey(watch,index));const wishlist=keys(state.wishlist),compare=keys(state.compare);const arabic=locale==='ar';const digits=(value:string)=>value.replace(/\D/g,'');const contactPhone='+'+digits(catalog.settings?.phone||'96595536453'),primaryWhatsApp='https://wa.me/'+digits(!catalog.settings?.whatsapp||digits(catalog.settings.whatsapp)===digits(storeIdentity.customerCare.whatsapp)?storeIdentity.orderWhatsApp:catalog.settings.whatsapp),secondaryWhatsApp='https://wa.me/'+digits(catalog.settings?.whatsappAlternates?.[0]?.number||'918719075552');return {ready,catalog,contactPhone,primaryWhatsApp,secondaryWhatsApp,...state,locale,wishlist,compare,arabic,t:(en:string,ar:string)=>arabic?ar:en,setLocale:(locale:'en'|'ar')=>update({locale}),notify:(notice:string)=>{update({notice});setTimeout(()=>{if(current.notice===notice)update({notice:''})},4000)},toggleWishlist:(id:string)=>update({wishlist:wishlist.includes(id)?wishlist.filter(value=>value!==id):[...wishlist,id]}),toggleCompare:(id:string)=>{if(!compare.includes(id)&&compare.length>=4){update({notice:arabic?'قارن حتى أربع ساعات.':'You can compare up to four watches.'});return}update({compare:compare.includes(id)?compare.filter(value=>value!==id):[...compare,id]})},setCart:(cart:CartLine[])=>update({cart}),addCart:(productId:string,variant:number,quantity=1)=>{const existing=state.cart.find(line=>line.productId===productId&&line.variant===variant);const selected=catalog.products.find(p=>p.id===productId&&p.published!==false)?.variants[variant];if(!selected||selected.active===false||!Number.isInteger(quantity)||quantity<1||quantity+(existing?.quantity??0)>Math.min(99,selected.stock??99)){update({notice:arabic?'تحقق من الكمية المتاحة لهذا اللون.':'Check the available quantity for this finish.'});return}update({cart:existing?state.cart.map(line=>line===existing?{...line,quantity:line.quantity+quantity}:line):[...state.cart,{productId,variant,quantity}],notice:arabic?'أُضيفت الساعة إلى حقيبتك.':'Added to your bag.'})}}}
