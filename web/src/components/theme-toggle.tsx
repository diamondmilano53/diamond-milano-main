'use client';

import {useEffect,useSyncExternalStore} from 'react';
import {Icon} from './icon';
import {useShop} from './shop';

type Appearance='light'|'dark';
const preferenceKey='dm.appearance';
let appearance:Appearance='light';
const listeners=new Set<()=>void>();
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}};
const snapshot=()=>appearance;
const serverSnapshot=():Appearance=>'light';

function storedAppearance():Appearance{
 try{return localStorage.getItem(preferenceKey)==='dark'?'dark':'light'}catch{return 'light'}
}

function applyAppearance(next:Appearance){
 appearance=next;
 const root=document.documentElement,changed=root.dataset.theme!==next;
 root.dataset.theme=next;
 root.style.colorScheme=next;
 if(changed)document.dispatchEvent(new CustomEvent('dm:themechange',{detail:{theme:next}}));
 listeners.forEach(listener=>listener());
}

export function ThemeToggle(){
 const {t}=useShop();
 const theme=useSyncExternalStore(subscribe,snapshot,serverSnapshot);
 useEffect(()=>{
  applyAppearance(storedAppearance());
  const sync=(event:StorageEvent)=>{if(event.key===preferenceKey||event.key===null)applyAppearance(storedAppearance())};
  window.addEventListener('storage',sync);
  return()=>window.removeEventListener('storage',sync);
 },[]);
 const label=theme==='dark'?t('Switch to light mode','التبديل إلى الوضع الفاتح'):t('Switch to dark mode','التبديل إلى الوضع الداكن');
 return <button type="button" className="icon-button theme-toggle" aria-label={label} title={label}
  aria-pressed={theme==='dark'} style={{width:44,height:44,minHeight:44,flexShrink:0}}
  onClick={()=>{
   const next:Appearance=theme==='dark'?'light':'dark';
   try{localStorage.setItem(preferenceKey,next)}catch{/* Keep the control usable when browser storage is unavailable. */}
   applyAppearance(next);
  }}><Icon name={theme==='dark'?'sun':'moon'} size={20}/></button>;
}
