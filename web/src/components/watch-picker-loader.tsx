'use client';
import { useEffect, useRef, useState } from 'react';
import { useCatalogueRefresh } from './shop';
import './watch-picker-loader.css';

export function useWatchPickerLoad(){
  const refresh=useCatalogueRefresh();
  const active=useRef<AbortController|null>(null);
  const [state,setState]=useState<'idle'|'pending'|'visible'|'error'>('idle');
  function cancel(){
    active.current?.abort();
    active.current=null;
    setState('idle');
  }
  async function load(){
    active.current?.abort();
    const controller=new AbortController();
    active.current=controller;
    setState('pending');
    const timer=window.setTimeout(()=>{
      if(!controller.signal.aborted)setState('visible');
    },120);
    try{
      await refresh(controller.signal,true);
      if(!controller.signal.aborted)setState('idle');
    }catch{
      if(!controller.signal.aborted)setState('error');
    }finally{
      window.clearTimeout(timer);
      if(active.current===controller)active.current=null;
    }
  }
  useEffect(()=>()=>active.current?.abort(),[]);
  return {load,cancel,state};
}

function Gear({x,y,r,teeth}:{x:number;y:number;r:number;teeth:number}){
  const points=Array.from({length:teeth*4},(_,i)=>{
    const angle=i*Math.PI*2/(teeth*4);
    const radius=i%4===1||i%4===2?r:r-3;
    return (x+Math.cos(angle)*radius).toFixed(2)+','+(y+Math.sin(angle)*radius).toFixed(2);
  }).join(' ');
  return <g strokeWidth="1.7"><polygon points={points} fill="var(--dm-metal)"/><circle cx={x} cy={y} r={r*.61}/><circle cx={x} cy={y} r={r*.21} fill="var(--dm-face)"/></g>;
}

export function WatchPickerLoader({label}:{label:string}){
  return <div className="watch-picker-loader" role="status"><span className="sr-only">{label}</span>
    <svg viewBox="0 0 240 240" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="120" cy="120" r="115" fill="var(--dm-face)" strokeWidth="3"/><circle cx="120" cy="120" r="106" strokeWidth="2"/><circle cx="120" cy="120" r="100"/>
      <path d="M32 107c11-36 38-54 73-58 33-4 66 9 85 43 10 18 15 35 14 50-5 27-25 50-53 62-31 13-69 7-94-19-21-21-31-48-25-78Z" strokeWidth="1.8"/>
      <path d="M40 103c20-35 57-49 92-41 26 5 48 25 61 54M41 156c11 18 27 33 47 39 24 8 53 5 73-8M68 49l13 14m65-24-5 18m47 0-9 17m20 90 12 7m-80 32 4 13m-70-24-7 10"/>
      <Gear x={71} y={90} r={28} teeth={14}/><Gear x={131} y={69} r={34} teeth={16}/><Gear x={178} y={112} r={25} teeth={13}/><Gear x={68} y={148} r={22} teeth={12}/><Gear x={146} y={167} r={24} teeth={14}/>
      <path d="M46 117C55 95 72 79 97 76l20 4m29 9 12-4c18 2 33 17 39 35M49 157c14 18 38 25 63 22 16-2 29-7 42-15" strokeWidth="2"/>
      <g fill="var(--dm-face)" strokeWidth="2"><circle cx="55" cy="75" r="5"/><circle cx="158" cy="58" r="5"/><circle cx="194" cy="138" r="5"/><circle cx="94" cy="187" r="5"/></g>
      <g className="watch-picker-rotor">
        <path d="M21 122H63c13 0 22-5 27-15 7-13 17-19 30-19s23 6 30 19c5 10 14 15 27 15h42a99 99 0 0 1-198 0Z" fill="var(--dm-face)" strokeWidth="2.7"/>
        <path d="M37 147a88 88 0 0 0 166 0" opacity=".55"/>
        <image href="/brand.svg" x="78" y="145" width="84" height="34"/>
      </g>
      <circle cx="120" cy="120" r="19" fill="var(--dm-face)" strokeWidth="2.5"/><circle cx="120" cy="120" r="11" strokeWidth="2"/><path d="m117 123 6-6" strokeWidth="2"/>
    </svg>
  </div>;
}
