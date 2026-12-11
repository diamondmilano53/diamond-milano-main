'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
export function VisitCounter({enabled}:{enabled:boolean}){
 const pathname=usePathname();
 useEffect(()=>{
  if(!enabled||navigator.doNotTrack==='1'||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl)return;
  try{
   let sessionId=sessionStorage.getItem('dm.visit.session');if(!sessionId){sessionId=crypto.randomUUID();sessionStorage.setItem('dm.visit.session',sessionId)}
   void fetch('/api/storefront/visits',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,path:pathname}),keepalive:true}).catch(()=>{});
  }catch{/* Counting is optional when browser storage is unavailable. */}
 },[enabled,pathname]);return null;
}
