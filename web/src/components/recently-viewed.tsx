'use client';
import {useEffect,useId,useSyncExternalStore} from 'react';
import {useShop} from './shop';
import {ProductCard} from './product-card';
import {parseRecentHistory,rememberFinish,recentHistoryKey,type RecentFinish} from '@/lib/recently-viewed';
import './recently-viewed.css';

const emptyHistory:RecentFinish[]=[];
let history:RecentFinish[]=emptyHistory,loaded=false;
const listeners=new Set<()=>void>();
function publish(next:RecentFinish[]){
 if(JSON.stringify(next)===JSON.stringify(history))return;
 history=next;
 for(const listener of listeners)listener();
}
function snapshot(){
 if(!loaded&&typeof window!=='undefined'){
  loaded=true;
  try{history=parseRecentHistory(localStorage.getItem(recentHistoryKey))}catch{/* Browsing still works without storage. */}
 }
 return history;
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 const storage=(event:StorageEvent)=>{
  if(event.key===recentHistoryKey||event.key===null)publish(parseRecentHistory(event.key===null?null:event.newValue));
 };
 window.addEventListener('storage',storage);
 return ()=>{listeners.delete(listener);window.removeEventListener('storage',storage)};
}
function remember(finish:RecentFinish){
 const next=rememberFinish(snapshot(),finish);
 publish(next);
 try{localStorage.setItem(recentHistoryKey,JSON.stringify(next))}catch{/* Session-only history remains available. */}
}
function clear(){
 publish(emptyHistory);
 try{localStorage.removeItem(recentHistoryKey)}catch{/* Clearing the current session remains available. */}
}

export function RecentlyViewed({productId,sku}:{productId:string;sku:string}){
 const {catalog,t}=useShop(),heading=useId();
 const visits=useSyncExternalStore(subscribe,snapshot,()=>emptyHistory);
 const watch=catalog.products.find(item=>item.id===productId&&item.published!==false);
 const active=Boolean(watch?.variants.some(variant=>variant.sku===sku&&variant.active!==false));
 useEffect(()=>{if(active)remember({productId,sku})},[active,productId,sku]);
 const rows=visits.flatMap(visit=>{
  if(visit.productId===productId&&visit.sku===sku)return [];
  const watch=catalog.products.find(item=>item.id===visit.productId&&item.published!==false);
  const index=watch?.variants.findIndex(variant=>variant.sku===visit.sku&&variant.active!==false)??-1;
  return watch&&index>=0?[{watch,index,sku:visit.sku}]:[];
 }).slice(0,4);
 if(!rows.length)return null;
 return <section className="recently-viewed-section" aria-labelledby={heading}>
  <div className="section-heading">
   <div><p className="eyebrow">{t('Continue browsing','تابع التصفح')}</p><h2 id={heading}>{t('Recently viewed watches','ساعات شاهدتها مؤخراً')}</h2></div>
   <button type="button" className="text-link" onClick={clear}>{t('Clear history','امسح السجل')}</button>
  </div>
  <div className="recently-viewed-grid">{rows.map(({watch,index,sku})=><ProductCard key={sku} watch={watch} variantIndex={index}/>)}</div>
 </section>;
}
