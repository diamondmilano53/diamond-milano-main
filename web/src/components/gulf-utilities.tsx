'use client';
import {isHomePath} from '@/lib/homepage';
import {useShop} from './shop';
import storeIdentity from '@/data/store-identity.json';
import {useEffect,useRef,useState} from 'react';
import {Icon} from './icon';
import {usePathname} from 'next/navigation';

function useHeroVisibility(){
 const pathname=usePathname();
 const [visible,setVisible]=useState(true);
 useEffect(()=>{
  if(!isHomePath(pathname))return;
  const hero=document.querySelector('.home-hero');
  if(!hero){const frame=requestAnimationFrame(()=>setVisible(false));return()=>cancelAnimationFrame(frame)}
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
  observer.observe(hero);
  return()=>observer.disconnect();
 },[pathname]);
 return isHomePath(pathname)&&visible;
}

export function GulfTicker(){
 const {t}=useShop();
 const [paused,setPaused]=useState(false);
 const message=t('Free delivery across Kuwait · The launch sale is live','توصيل مجاني إلى جميع مناطق الكويت · عروض الإطلاق متاحة الآن');
 const control=paused?t('Resume announcement','استئناف الشريط'):t('Pause announcement','إيقاف الشريط مؤقتًا');
 return <aside className="gulf-ticker" data-paused={paused} aria-label={t('Store information','معلومات المتجر')}><div className="gulf-ticker-window"><div id="store-announcement-track" className="gulf-ticker-track">{[0,1].map(copy=><div key={copy} aria-hidden={copy===1?true:undefined}>{[0,1,2].map(index=><span key={index} aria-hidden={index>0?true:undefined}>{message}</span>)}</div>)}</div></div><button className="gulf-ticker-toggle" type="button" aria-label={control} title={control} aria-pressed={paused} aria-controls="store-announcement-track" onClick={()=>setPaused(value=>!value)}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">{paused?<path d="M4 2.5 13 8l-9 5.5Z"/>:<path d="M4 2h3v12H4Zm5 0h3v12H9Z"/>}</svg></button></aside>
}
export function GulfWhatsApp(){
 const {t}=useShop(),pathname=usePathname(),heroVisible=useHeroVisibility();
 const [opened,setOpened]=useState(false);
 const widget=useRef<HTMLElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const primaryWhatsApp='https://wa.me/'+storeIdentity.customerCare.whatsapp.replace(/\D/g,'');
 useEffect(()=>{
  const root=widget.current;
  if(!root)return;
  let frame=0;
  function place(){
   frame=0;if(!root)return;
   const fixed=[...document.querySelectorAll<HTMLElement>('.mobile-store-dock,.sticky-purchase,.compare-bar')];
   const bars=fixed.map(el=>el.getBoundingClientRect()).filter(r=>r.height&&r.top<innerHeight&&r.bottom>innerHeight-160);
   const footer=document.querySelector('.site-footer,.checkout-footer')?.getBoundingClientRect();
   const editing=Boolean(document.querySelector('.checkout-form:focus-within,dialog[open]'));
   root.dataset.suppressed=String(editing||Boolean(footer&&footer.top<innerHeight-70));
   let bottom=bars.length?innerHeight-Math.min(...bars.map(r=>r.top))+14:18;
   const left=document.documentElement.dir==='rtl'?18:innerWidth-66;
   // Move past local purchase, filter and photo controls, not through them.
   const controls=[...document.querySelectorAll<HTMLElement>('#main button,#main select,#main .card-pricing,#main .card-swatches,#main .product-card-copy,#main .finish-selection,#main .product-price,#main .product-price-row')]
    .map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight);
   for(let step=0;step<5;step++){
    const top=innerHeight-bottom-48;
    const conflict=controls.find(r=>r.left<left+48&&r.right>left&&r.top<top+48&&r.bottom>top);
    if(!conflict)break;
    bottom=innerHeight-conflict.top+12;
   }
   root.style.setProperty('--support-bottom',bottom+'px');
   if(bottom>innerHeight*.65)root.dataset.suppressed='true';
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(place)};
  const close=(event:KeyboardEvent)=>{if(event.key==='Escape'&&root.querySelector('.support-contact-panel')){setOpened(false);trigger.current?.focus()}};
  const outside=(event:PointerEvent)=>{if(!root?.contains(event.target as Node))setOpened(false)};
  const observer=new ResizeObserver(schedule);
  for(const el of document.querySelectorAll('.mobile-store-dock,.sticky-purchase,.compare-bar,#main'))observer.observe(el);
  const changes=new MutationObserver(schedule);
  changes.observe(document.body,{childList:true,subtree:true});
  place();
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('dm:scroll',schedule);
  window.addEventListener('resize',schedule);
  document.addEventListener('focusin',schedule);
  document.addEventListener('focusout',schedule);
  document.addEventListener('keydown',close);
  document.addEventListener('pointerdown',outside);
  return()=>{
   cancelAnimationFrame(frame);observer.disconnect();changes.disconnect();
   window.removeEventListener('scroll',schedule);window.removeEventListener('dm:scroll',schedule);window.removeEventListener('resize',schedule);
   document.removeEventListener('focusin',schedule);document.removeEventListener('focusout',schedule);
   document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',outside);
  };
 },[pathname]);
 return <aside className="support-widget" ref={widget} hidden={heroVisible||pathname==='/cart'||pathname==='/checkout'} aria-label={t('Customer support','مساعدة العملاء')}>
  <button ref={trigger} className="gulf-whatsapp" aria-label={t('Open WhatsApp customer support','افتح خدمة العملاء عبر واتساب')} aria-expanded={opened} aria-controls="support-contact-panel" onClick={()=>setOpened(v=>!v)}>
   <svg data-icon="whatsapp" aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a9.2 9.2 0 0 1-13.7 8L3 21l1.4-4.4A9.2 9.2 0 1 1 21 11.5Z"/><path d="m8.4 7.2 1.5 2.4-1.1 1.3c.8 1.7 2 2.9 3.7 3.7l1.3-1.1 2.4 1.5c.2.2.3.6.1.9-.5 1-1.4 1.7-2.5 1.5-4.2-.8-7.5-4.1-8.3-8.3-.2-1.1.5-2 1.5-2.5.3-.2.7-.1.9.1Z"/></svg>
  </button>
  {opened&&<div className="support-contact-panel" id="support-contact-panel">
   <button className="icon-button support-close" aria-label={t('Close customer support','أغلق مساعدة العملاء')} onClick={()=>{setOpened(false);trigger.current?.focus()}}><Icon name="close" size={17}/></button>
   <p>{t('How can we help?','كيف نساعدك؟')}</p><span>{t('Ask Murtaza about choosing your watch.','اسأل مرتضى عن اختيار ساعتك.')}</span>
   <a className="button" href={primaryWhatsApp} target="_blank" rel="noreferrer" onClick={()=>setOpened(false)}>{t('Chat on WhatsApp','تواصل عبر واتساب')}<Icon name="arrow" size={16}/></a>
  </div>}
 </aside>;
}
