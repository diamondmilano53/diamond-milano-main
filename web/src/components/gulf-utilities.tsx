'use client';
import {useShop} from './shop';
import storeIdentity from '@/data/store-identity.json';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';

function useHeroVisibility(){
 const pathname=usePathname();
 const [visible,setVisible]=useState(true);
 useEffect(()=>{
  if(pathname!=='/')return;
  const hero=document.querySelector('.home-hero');
  if(!hero){const frame=requestAnimationFrame(()=>setVisible(false));return()=>cancelAnimationFrame(frame)}
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
  observer.observe(hero);
  return()=>observer.disconnect();
 },[pathname]);
 return pathname==='/'&&visible;
}

export function GulfTicker(){
 const {t}=useShop();
 const message=t('Free delivery across Kuwait · The launch sale is live','توصيل مجاني إلى جميع مناطق الكويت · عروض الإطلاق متاحة الآن');
 return <aside className="gulf-ticker" aria-label={t('Store information','معلومات المتجر')}><div className="gulf-ticker-window"><div className="gulf-ticker-track">{[0,1].map(copy=><div key={copy} aria-hidden={copy===1?true:undefined}>{[0,1,2].map(index=><span key={index} aria-hidden={index>0?true:undefined}>{message}</span>)}</div>)}</div></div></aside>
}
export function GulfWhatsApp(){const {t}=useShop();const heroVisible=useHeroVisibility();const primaryWhatsApp='https://wa.me/'+storeIdentity.customerCare.whatsapp.replace(/\D/g,'');return <a className="gulf-whatsapp" hidden={heroVisible} href={primaryWhatsApp} target="_blank" rel="noreferrer" aria-label={t('Customer care · Murtaza · WhatsApp +965 9553 6453','خدمة العملاء · مرتضى · واتساب +965 9553 6453')}><svg data-icon="whatsapp" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a9.2 9.2 0 0 1-13.7 8L3 21l1.4-4.4A9.2 9.2 0 1 1 21 11.5Z"/><path d="m8.4 7.2 1.5 2.4-1.1 1.3c.8 1.7 2 2.9 3.7 3.7l1.3-1.1 2.4 1.5c.2.2.3.6.1.9-.5 1-1.4 1.7-2.5 1.5-4.2-.8-7.5-4.1-8.3-8.3-.2-1.1.5-2 1.5-2.5.3-.2.7-.1.9.1Z"/></svg><span>{t('Need help? Chat with us.','تحتاج مساعدة؟ تواصل معنا.')}</span></a>}
