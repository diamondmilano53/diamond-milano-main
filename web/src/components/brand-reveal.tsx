'use client';
import {useEffect,useId,useRef} from 'react';

export function BrandReveal({onDone,skipLabel}:{onDone:()=>void;skipLabel:string}){
 const root=useRef<HTMLDivElement>(null),aperture=useRef<SVGGElement>(null),cover=useRef<SVGRectElement>(null),id=useId().replaceAll(':','');
 useEffect(()=>{
  const element=root.current,mark=aperture.current,shade=cover.current;if(!element||!mark||!shade)return;
  const {width,height}=element.getBoundingClientRect(),scale=Math.min(265,width*.62)/143;
  const transform=(value:number)=>`translate(${width/2}px,${height/2}px) scale(${value})`;
  const reveal=mark.animate([{transform:transform(scale),offset:0},{transform:transform(scale),offset:.2,easing:'cubic-bezier(.65,0,.18,1)'},{transform:transform(Math.max(width,height)/8),offset:1}],{duration:2100,fill:'both'});
  const fade=shade.animate([{opacity:1,offset:0},{opacity:1,offset:.55},{opacity:0,offset:1}],{duration:2100,fill:'both'});
  const finish=()=>onDone(),escape=(event:KeyboardEvent)=>{if(event.key==='Escape')finish()};document.addEventListener('keydown',escape);reveal.finished.then(finish,()=>{});const timeout=setTimeout(finish,2450);
  return()=>{reveal.cancel();fade.cancel();clearTimeout(timeout);document.removeEventListener('keydown',escape)};
 },[onDone]);
 return <div className="brand-reveal" ref={root} aria-label="Diamond Milano brand reveal"><svg width="100%" height="100%" aria-hidden="true"><defs><filter id={id+'-black'}><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter><mask id={id+'-mask'} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="white"/><g ref={aperture}><image href="/brand.svg" x="-71.5" y="-29" width="143" height="58" filter={'url(#'+id+'-black)'}/></g></mask></defs><rect ref={cover} width="100%" height="100%" fill="#203c2c" mask={'url(#'+id+'-mask)'}/></svg><button className="brand-reveal-skip" onClick={onDone}>{skipLabel} ↗</button></div>
}
