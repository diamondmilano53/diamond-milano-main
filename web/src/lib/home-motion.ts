import {motionDisabled} from './motion-review';
// Scroll work is scheduled once per frame and only for nearby homepage sections.
export function attachHomeMotion(root:HTMLElement){
 const html=document.documentElement,preference=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=matchMedia('(max-width:900px), (max-height:700px)');
 const targets=Array.from(root.querySelectorAll<HTMLElement>('[data-motion-track]')).filter(element=>{
  const track=element.dataset.motionTrack;
  if(track==='parallax')return !motionDisabled('parallax');
  if(track==='reveal')return !motionDisabled('reveal');
  if(track==='sideways')return !motionDisabled('sideways');
  if(track==='arc')return !motionDisabled('arc');
  if(track==='zoom')return !motionDisabled('zoom');
  if(track==='pinned')return ['pinned','demo','emblem','zoom','focus'].some(key=>!motionDisabled(key as import('./motion-review').MotionEffect));
  return true;
 });
 const lines=new Map(targets.map(el=>[el,Array.from(el.querySelectorAll<HTMLElement>('[data-motion-line]'))]));
 const nearby=new Set(targets);
 let frame=0,disposed=false;
 const clamp=(n:number)=>Math.max(0,Math.min(1,n));
 const render=()=>{
  frame=0;if(disposed||preference.matches||!targets.length)return;
  const height=innerHeight,top=(document.querySelector('.site-header')?.getBoundingClientRect().height||124)+18;
  const reads=Array.from(nearby,element=>({element,rect:element.getBoundingClientRect()}));
  for(const {element,rect} of reads){
   const progress=clamp((height-rect.top)/(height+rect.height));
   const entered=clamp((height*.94-rect.top)/(height*.65));
   const pinned=clamp((top-rect.top)/Math.max(1,rect.height-height+top));
   element.style.setProperty('--motion-progress',progress.toFixed(4));
   element.style.setProperty('--motion-enter',entered.toFixed(4));
   element.style.setProperty('--motion-scene',pinned.toFixed(4));
   for(const [index,line] of (lines.get(element)||[]).entries()){
    const reveal=clamp((height*.9-rect.top)/(Math.min(rect.height,height*.5)+height*.2));
    line.style.setProperty('--line-reveal',clamp(reveal*1.8-index*.18).toFixed(4));
   }
   const count=Number(element.dataset.motionScenes);
   if(count>1&&!element.dataset.motionManual&&!motionDisabled('demo')){
    const value=compact.matches||motionDisabled('pinned')?clamp((progress-.23)/.54):pinned;
    const step=Math.min(count-1,Math.floor(value*count));
    if(element.dataset.motionStep!==String(step)){
     element.dataset.motionStep=String(step);
     element.dispatchEvent(new CustomEvent('dm:scenechange',{detail:step}));
    }
   }
  }
 };
 const schedule=()=>{if(!frame&&!preference.matches)frame=requestAnimationFrame(render)};
 const sync=()=>{
  cancelAnimationFrame(frame);frame=0;
  html.dataset.cinematicMotion=preference.matches||!targets.length?'off':compact.matches?'compact':'full';
  schedule();
 };
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){if(entry.isIntersecting)nearby.add(entry.target as HTMLElement);else nearby.delete(entry.target as HTMLElement)}
  schedule();
 },{rootMargin:'25% 0px'});
 targets.forEach(target=>observer.observe(target));
 const resize=new ResizeObserver(schedule);resize.observe(root);
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('dm:scroll',schedule);window.addEventListener('resize',sync,{passive:true});
 preference.addEventListener('change',sync);compact.addEventListener('change',sync);
 sync();
 return()=>{
  disposed=true;cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();
  window.removeEventListener('scroll',schedule);window.removeEventListener('dm:scroll',schedule);window.removeEventListener('resize',sync);
  preference.removeEventListener('change',sync);compact.removeEventListener('change',sync);
  delete html.dataset.cinematicMotion;
  for(const target of targets){for(const prop of ['--motion-progress','--motion-enter','--motion-scene'])target.style.removeProperty(prop)}
  for(const group of lines.values())for(const line of group)line.style.removeProperty('--line-reveal');
 };
}
