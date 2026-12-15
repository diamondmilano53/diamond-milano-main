'use client';

import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {brandLabel,finishHref,productTitle,type Watch} from '@/lib/catalogue';
import {Icon} from './icon';
import {useShop} from './shop';
import './product-share.css';

type ShareMethod='native'|'whatsapp'|'facebook'|'x'|'email'|'copy';

export function ProductShare({watch,index}:{watch:Watch;index:number}) {
  const {arabic,t,notify}=useShop();
  const variant=watch.variants[index];
  // Use the selected finish and public origin, including while browsing a private preview.
  const url=new URL(finishHref(watch,index,arabic),'https://diamondmilano.com').href;
  const title=[brandLabel(variant,arabic),productTitle(watch,variant,arabic),variant.dial[Number(arabic)]].filter(Boolean).join(' · ');
  const [open,setOpen]=useState(false),[sharing,setSharing]=useState(false);
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null);
  const mounted=useRef(true),menuId=useId();

  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  useEffect(()=>{
    if(!open)return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({preventScroll:true});
    function outside(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false)}
    function focusOutside(event:FocusEvent){if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false)}
    function escape(event:globalThis.KeyboardEvent){if(event.key==='Escape'){event.preventDefault();setOpen(false);trigger.current?.focus({preventScroll:true})}}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',focusOutside);
    document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',focusOutside);document.removeEventListener('keydown',escape)};
  },[open]);

  function close(){setOpen(false);trigger.current?.focus({preventScroll:true})}
  function shared(method:ShareMethod){window.dispatchEvent(new CustomEvent('dm:product-share',{detail:{method,sku:variant.sku,url}}))}
  async function share(){
    if(sharing)return;
    if(open){close();return}
    if(typeof navigator.share!=='function'){setOpen(true);return}
    setSharing(true);
    try{await navigator.share({title,text:title,url});shared('native')}
    catch(error){if(mounted.current&&!(error&&typeof error==='object'&&'name' in error&&error.name==='AbortError'))setOpen(true)}
    finally{if(mounted.current)setSharing(false)}
  }
  async function copy(){
    close();
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
      else{
        const field=document.createElement('textarea');
        field.value=url;field.readOnly=true;field.style.cssText='position:fixed;inset:0;opacity:0;pointer-events:none';
        document.body.append(field);field.select();
        let copied=false;
        try{copied=document.execCommand('copy')}finally{field.remove()}
        if(!copied)throw new Error('Clipboard unavailable');
      }
      shared('copy');notify(t('Link copied.','تم نسخ الرابط.'));
    }catch{notify(t('Could not copy the link. Please try again.','تعذّر نسخ الرابط. يُرجى المحاولة مجدداً.'))}
  }
  function menuKeys(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Tab'){close();return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    event.preventDefault();
    const items=Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')||[]);
    const current=items.indexOf(document.activeElement as HTMLElement);
    const next=event.key==='Home'?0:event.key==='End'?items.length-1:(current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
    items[next]?.focus();
  }
  const destinations:[Exclude<ShareMethod,'native'|'copy'>,string,string][]=[
    ['whatsapp','WhatsApp','https://wa.me/?text='+encodeURIComponent(title+'\n'+url)],
    ['facebook','Facebook','https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)],
    ['x','X','https://twitter.com/intent/tweet?text='+encodeURIComponent(title)+'&url='+encodeURIComponent(url)],
    ['email',t('Email','البريد الإلكتروني'),'mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(title+'\n'+url)]
  ];
  return <div className="product-share" ref={root} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}>
    <button ref={trigger} type="button" className="product-share-trigger" aria-label={t('Share this watch','شارك هذه الساعة')} title={t('Share this watch','شارك هذه الساعة')} aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined} aria-busy={sharing||undefined} onClick={share} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true)}}}>
      <span className="product-share-symbol" aria-hidden="true"/><span className="product-share-label">{t('Share','مشاركة')}</span>
    </button>
    {open&&<div ref={menu} id={menuId} className="product-share-menu" role="menu" aria-label={t('Share this watch','شارك هذه الساعة')} onKeyDown={menuKeys}>
      {destinations.map(([method,label,href])=><a key={method} role="menuitem" tabIndex={-1} href={href} target={method==='email'?undefined:'_blank'} rel={method==='email'?undefined:'noopener noreferrer'} onClick={()=>{shared(method);close()}}>{label}<span aria-hidden="true">↗</span></a>)}
      <button type="button" role="menuitem" tabIndex={-1} onClick={copy}><Icon name="link" size={16}/>{t('Copy link','نسخ الرابط')}</button>
    </div>}
  </div>;
}
