'use client';
import {useEffect} from 'react';

function sectionSurface(element:Element){
  for(let node:Element|null=element;node;node=node.parentElement){
    const color=getComputedStyle(node).backgroundColor;
    const values=color.match(/[\d.]+/g)?.map(Number);
    if(values&&values.length>=3&&(values[3]??1)>.95)return {color,dark:values[0]*.2126+values[1]*.7152+values[2]*.0722<145};
  }
  return {color:'#fbfaf6',dark:false};
}

export function useHeaderSurface(pathname:string){
  useEffect(()=>{
    const header=document.querySelector<HTMLElement>('header.site-header');
    if(!header)return;
    let frame=0,lastPaint=0,settleUntil=0;
    function paint(){
      if(!header)return;
      const bottom=header.getBoundingClientRect().bottom;
      const elements=document.elementsFromPoint(innerWidth/2,Math.max(1,Math.min(innerHeight-1,bottom+2)));
      const content=elements.find(element=>!element.closest('dialog,.site-header,.gulf-whatsapp,.mobile-store-dock')&&element.closest('#main,.site-footer'));
      const section=content?.closest('section,footer')||content?.closest('aside')||document.body;
      const surface=sectionSurface(section);
      const hero=document.querySelector('.home-hero');
      const heroVisible=pathname==='/'&&hero!==null&&content!==undefined&&hero.contains(content);
      header.style.setProperty('--header-surface',surface.color);
      header.style.setProperty('--header-ink',surface.dark?'#f4f1e8':'#17382a');
      header.style.setProperty('--header-logo-filter',surface.dark?'brightness(0) invert(1)':'none');
      header.dataset.heroVisible=String(heroVisible);
      header.dataset.sectionTone=surface.dark?'dark':'light';
    }
    function tick(time:number){
      frame=0;
      if(time-lastPaint>90){paint();lastPaint=time}
      if(time<settleUntil)frame=requestAnimationFrame(tick);
    }
    function schedule(){
      settleUntil=performance.now()+1600;
      if(!frame)frame=requestAnimationFrame(tick);
    }
    paint();
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    document.addEventListener('load',schedule,true);
    const resize=new ResizeObserver(schedule);
    resize.observe(header);
    return()=>{
      cancelAnimationFrame(frame);resize.disconnect();
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      document.removeEventListener('load',schedule,true);
    };
  },[pathname]);
}
