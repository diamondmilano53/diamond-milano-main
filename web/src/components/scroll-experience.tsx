'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {useShop} from './shop';
import {Icon} from './icon';
import {ProductCard} from './product-card';
import {ResponsivePhoto} from './responsive-photo';
import {attachHomeMotion} from '@/lib/home-motion';
import {motionDisabled} from '@/lib/motion-review';
import {gsap,ScrollTrigger} from '@/lib/storefront-scroll';
import {brandLabel,finishHref,productTitle,priceLabel,watchImage,type Catalog,type Finish} from '@/lib/catalogue';

function exactFinishes(catalog:Catalog,skus:string[]):Finish[]{
 return skus.flatMap(sku=>{
  for(const watch of catalog.products){
   if(watch.published===false)continue;
   const index=watch.variants.findIndex(v=>v.sku===sku&&v.active!==false);
   if(index>=0)return [{watch,index,variant:watch.variants[index]}];
  }
  return [];
 });
}
export function HomeMotion({children}:{children:ReactNode}){
 const {arabic,catalog}=useShop();
 useEffect(()=>{const root=document.getElementById('main');if(root)return attachHomeMotion(root)},[arabic,catalog]);
 return <>{children}</>;
}
export function MotionLines({lines}:{lines:string[]}){
 return <span className="motion-lines" data-motion-track="reveal" data-motion-effect="line-by-line-reveal"><span className="motion-readable">{lines.join(' ')}</span><span aria-hidden="true">{lines.map((line,i)=><span className="motion-line-mask" key={i}><span data-motion-line>{line}</span></span>)}</span></span>;
}
export function SidewaysSignature(){
 const {t}=useShop();
 return <div id="sideways-signature" className="sideways-signature" data-motion-track="sideways" data-motion-effect="sideways-text" aria-hidden="true"><div>{[0,1].map(i=><span key={i}>{t('YOUR TIME. YOUR SIGNATURE.','وقتك. بصمتك.')} <i>✦</i> DIAMOND MILANO <i>✦</i> </span>)}</div></div>;
}

const monogramPaths=['M54.7 74 V45.05 H67.85 L77.97 58.10 L86.23 45.1','M60.1 61.65 V50.35 H66.52 L78.15 65.98 L87.28 54.06 V72.3','M93.26 45.05 V72.40','M61.4 67.65 Q65.35 67.18 69.45 64.6','M61.52 73.68 Q67.8 73.27 72.42 69.87'];
function BrandEmblem(){
 return <div className="motion-emblem" data-motion-effect="fixed-3d-model" aria-hidden="true"><div className="emblem-object">{Array.from({length:9},(_,i)=><svg viewBox="49 39 51 42" key={i} style={{transform:'translateZ('+i*2+'px)'}}><g fill="none" stroke="currentColor" strokeWidth="1.82" strokeLinecap="square">{monogramPaths.map(d=><path key={d} d={d}/>)}</g></svg>)}</div></div>;
}

export function ScrollWatchStory(){
 const {catalog,t,arabic}=useShop(),lang=Number(arabic);
 const rows=exactFinishes(catalog,['DM-002-01','DM-002-03','DM-002-14']);
 const root=useRef<HTMLElement>(null),[chosen,setChosen]=useState(0),[warmScenes,setWarmScenes]=useState(false);
 useEffect(()=>{
  const element=root.current;if(!element)return;
  const change=(event:Event)=>setChosen((event as CustomEvent<number>).detail);
  element.addEventListener('dm:scenechange',change);
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){setWarmScenes(true);observer.disconnect()}
  },{rootMargin:'900px 0px'});
  observer.observe(element);
  return()=>{element.removeEventListener('dm:scenechange',change);observer.disconnect()};
 },[]);
 if(!rows.length)return null;
 const current=Math.min(chosen,rows.length-1),row=rows[current];
 const choose=(index:number)=>{setChosen(index);if(root.current){root.current.dataset.motionStep=String(index);root.current.dataset.motionManual='true'}};
 return <section id="signature-in-motion" ref={root} className="scroll-watch-story" data-motion-track="pinned" data-motion-scenes={rows.length} data-motion-effect="pinned-heading focus-frame-slider scroll-triggered-demo" aria-labelledby="signature-motion-heading">
  <div className="scroll-watch-stage container">
   <div className="scroll-watch-copy"><p className="eyebrow">{t('The signature edit','مختارات البصمة')}</p><h2 id="signature-motion-heading"><MotionLines lines={[t('Your signature.','بصمتك.'),t('In every shade.','بكل لون.')]} /></h2><p>{t('Explore the finishes. Find the one that feels like you.','استكشف الألوان. واعثر على ما يشبهك.')}</p><BrandEmblem/><p className="motion-scroll-cue">{t('Scroll to explore · or choose a finish','مرّر للاستكشاف · أو اختر لوناً')} <span aria-hidden="true">↓</span></p></div>
   <div className="scroll-watch-gallery">
    <div className="motion-focus-frame" data-motion-effect="3d-card-zoom"><span className="focus-corner corner-start" aria-hidden="true"/><span className="focus-corner corner-end" aria-hidden="true"/>
     <div className="motion-photo-stack">{rows.map((item,i)=><div key={item.variant.sku} className="motion-photo" data-active={i===current} aria-hidden={i!==current}><picture style={{display:'contents'}}>{catalog.details[item.variant.images[0]]?.cardImage&&<source media="(max-width:700px)" srcSet={catalog.details[item.variant.images[0]].cardImage}/>}<ResponsivePhoto src={watchImage(catalog,item.watch,item.index)} alt={productTitle(item.watch,item.variant,arabic)+' · '+item.variant.dial[lang]+' · '+item.variant.sku} width={1122} height={1402} sizes="(max-width:700px) 90vw, 52vw" loading={warmScenes?'eager':'lazy'}/></picture></div>)}</div>
     <span className="motion-scene-count" aria-hidden="true"><bdi>{String(current+1).padStart(2,'0')} / {String(rows.length).padStart(2,'0')}</bdi></span>
    </div>
    <div className="motion-watch-info" aria-live="off"><div><p className="eyebrow">{brandLabel(row.variant,arabic)}</p><h3 id="signature-selected-watch">{productTitle(row.watch,row.variant,arabic)}</h3><p>{row.variant.dial[lang]}</p><bdi className="motion-watch-price">{priceLabel(row.variant,arabic)}</bdi></div><Link className="text-link motion-watch-link" href={finishHref(row.watch,row.index,arabic)} data-sku={row.variant.sku}>{t('Explore this watch','استكشف هذه الساعة')}<Icon name="arrow" size={18}/></Link></div>
    <div className="motion-finish-choices" role="group" aria-label={t('Choose a finish','اختر لوناً')}>{rows.map((item,i)=><button key={item.variant.sku} type="button" aria-pressed={i===current} onClick={()=>choose(i)} aria-label={item.variant.dial[lang]+' · '+item.variant.sku}><Image src={catalog.details[item.variant.images[0]]?.cardImage||watchImage(catalog,item.watch,item.index)} alt="" width={32} height={40} unoptimized/><span>{item.variant.dial[lang]}</span></button>)}</div>
   </div>
  </div>
 </section>;
}

export function ArcWatchCarousel(){
 const {catalog,t,arabic}=useShop(),viewport=useRef<HTMLDivElement>(null);
 const rows=exactFinishes(catalog,['DM-001-02','DM-002-01','DM-003-01','DM-004-01','DM-007-01','DM-010-01']);
 useLayoutEffect(()=>{
  const element=viewport.current,section=element?.closest<HTMLElement>('#watch-arc'),stage=section?.querySelector<HTMLElement>('.arc-watch-stage');
  if(!element||!section||!stage)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),cards=Array.from(element.querySelectorAll<HTMLElement>('.arc-card-shell'));
  let frame=0,manualTimer=0,context:gsap.Context|undefined,progress=0,manualOffset=0;
  const draw=()=>{
   frame=0;const bounds=element.getBoundingClientRect(),center=bounds.left+bounds.width/2;
   const positions=cards.map(card=>({card,offset:Math.max(-1.6,Math.min(1.6,(card.getBoundingClientRect().left+card.clientWidth/2-center)/Math.max(1,element.clientWidth*.5)))}));
   for(const {card,offset} of positions){card.style.setProperty('--arc-angle',motion.matches||motionDisabled('arc')?'0deg':(offset*6).toFixed(2)+'deg');card.style.setProperty('--arc-drop',motion.matches||motionDisabled('arc')?'0px':(offset*offset*10).toFixed(2)+'px')}
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
  const manual=()=>{
   if(element.dataset.manualScroll==='true'){
    const max=element.scrollWidth-element.clientWidth;
    manualOffset=element.scrollLeft-((arabic?0:max)-progress*max);
    clearTimeout(manualTimer);manualTimer=window.setTimeout(()=>{delete element.dataset.manualScroll},180);
   }
   schedule();
  };
  const clear=()=>{context?.revert();context=undefined;manualOffset=0;delete section.dataset.scrollDriven;element.dataset.scrollDriven='false'};
  const setup=()=>{
   clear();
   if(motion.matches||motionDisabled('arc')||innerHeight<600||document.documentElement.dataset.scrollEngine!=='gsap'){schedule();return}
   section.dataset.scrollDriven='true';element.dataset.scrollDriven='true';
   const travel=()=>Math.max(1,element.scrollWidth-element.clientWidth);
   const size=()=>section.style.setProperty('--arc-travel',travel()+'px');size();
   const update=(self:ScrollTrigger)=>{
    const max=travel();progress=self.progress;
    const next=(arabic?0:max)-progress*max+manualOffset;
    element.scrollTo({left:Math.max(arabic?-max:0,Math.min(arabic?0:max,next)),behavior:'instant'});
    schedule();
   };
   context=gsap.context(()=>{
    ScrollTrigger.create({id:'watch-arc',trigger:section,pin:stage,pinType:'transform',pinSpacing:false,
     start:()=> 'top top+=' + ((document.querySelector('.site-header')?.getBoundingClientRect().bottom||124)+12),
     end:()=> '+='+travel(),anticipatePin:1,invalidateOnRefresh:true,onRefreshInit:size,onUpdate:update,onRefresh:update});
   },section);
   ScrollTrigger.refresh();schedule();
  };
  setup();
  element.addEventListener('scroll',manual,{passive:true});window.addEventListener('resize',setup,{passive:true});
  window.addEventListener('dm:scroll-ready',setup);window.addEventListener('dm:scroll-teardown',clear);motion.addEventListener('change',setup);
  return()=>{clear();clearTimeout(manualTimer);cancelAnimationFrame(frame);element.removeEventListener('scroll',manual);window.removeEventListener('resize',setup);window.removeEventListener('dm:scroll-ready',setup);window.removeEventListener('dm:scroll-teardown',clear);motion.removeEventListener('change',setup);section.style.removeProperty('--arc-travel')};
 },[arabic,rows.length]);
 if(!rows.length)return null;
 const move=(direction:number)=>{
  const element=viewport.current;if(!element)return;
  element.dataset.manualScroll='true';
  element.scrollBy({left:direction*(arabic?-1:1)*Math.min(330,element.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 return <section id="watch-arc" className="arc-watch-section section" data-motion-track="arc" data-motion-effect="card-arc-carousel" aria-labelledby="arc-watch-heading"><div className="arc-watch-stage"><div className="container section-heading"><div><p className="eyebrow">{t('A watch for every side of you','ساعة لكل جانب منك')}</p><h2 id="arc-watch-heading">{t('Find your next favourite.','اعثر على ساعتك المفضّلة.')}</h2></div><div className="arc-controls"><button type="button" className="icon-button" aria-label={t('Previous watches','الساعات السابقة')} onClick={()=>move(-1)}><Icon name="arrow" size={20} style={{transform:arabic?'none':'rotate(180deg)'}}/></button><button type="button" className="icon-button" aria-label={t('Next watches','الساعات التالية')} onClick={()=>move(1)}><Icon name="arrow" size={20} style={{transform:arabic?'rotate(180deg)':'none'}}/></button></div></div>
  <div className="arc-watch-viewport" ref={viewport} role="region" aria-roledescription={t('carousel','عرض شرائح')} aria-label={t('Explore watch designs','استكشف تصاميم الساعات')} tabIndex={0} onPointerDown={event=>{event.currentTarget.dataset.manualScroll='true'}} onWheel={event=>{if(Math.abs(event.deltaX)>Math.abs(event.deltaY))event.currentTarget.dataset.manualScroll='true'}} onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();move((event.key==='ArrowRight'?1:-1)*(arabic?-1:1))}}}>
   <div className="arc-watch-track">{rows.map(row=><div className="arc-card-shell" key={row.variant.sku}><div className="arc-watch-card"><ProductCard headingIdPrefix="arc" watch={row.watch} variantIndex={row.index}/></div></div>)}</div>
  </div><p className="arc-hint">{t('Swipe to explore. Choose a watch to see every finish.','اسحب للاستكشاف. اختر ساعة لرؤية جميع ألوانها.')}</p></div>
 </section>;
}
