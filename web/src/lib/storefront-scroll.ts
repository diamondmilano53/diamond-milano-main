import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ScrollSmoother} from 'gsap/ScrollSmoother';
import {motionDisabled} from './motion-review';

export {gsap,ScrollTrigger,ScrollSmoother};

const stickySelectors='.scroll-watch-stage,.collection-poster,.product-photo-card,.product-information,.bag-summary,.checkout-selection,.account-entry:has(.profile-form) .account-visual';

export function attachStorefrontScroll(){
 gsap.registerPlugin(ScrollTrigger,ScrollSmoother);
 const html=document.documentElement,content=document.getElementById('smooth-content');
 if(!content)return()=>{};
 const media=gsap.matchMedia();
 media.add('(prefers-reduced-motion: no-preference)',()=>{
  let disposed=false,frame=0;
  html.dataset.scrollEngine='gsap';
  const formRoute=['/checkout','/account'].includes(location.pathname);
  const smoother=ScrollSmoother.create({wrapper:'#smooth-wrapper',content,smooth:formRoute||motionDisabled('smooth')?0:.8,smoothTouch:0,effects:false,
   onFocusIn:(_self,event)=>{
    const target=event.target;
    if(!(target instanceof HTMLElement)||!target.closest('.commerce-consent,.cookie-settings-link'))return;
    const box=target.getBoundingClientRect(),top=document.querySelector('.site-header')?.getBoundingClientRect().bottom||0;
    const bottom=Math.min(innerHeight,document.querySelector('.mobile-store-dock')?.getBoundingClientRect().top??innerHeight);
    // Keep an already visible consent button still between pointer-down and click.
    if(box.top>=top&&box.bottom<=bottom)return false;
   },
   onUpdate:()=>window.dispatchEvent(new Event('dm:scroll'))});
  html.dataset.scrollSmoothing=String(smoother.smooth()>0);
  const keepConsentFocusStill=(event:FocusEvent)=>{
   if(!(event.target instanceof HTMLElement)||!event.target.closest('.commerce-consent,.cookie-settings-link'))return;
   const wrapper=document.getElementById('smooth-wrapper'),offset=wrapper?.scrollTop||0;
   if(wrapper&&offset){
    // Transfer native focus scrolling before ScrollSmoother resets the wrapper.
    wrapper.scrollTop=0;
    smoother.scrollTop(smoother.scrollTop()+offset);
   }
  };
  window.addEventListener('focusin',keepConsentFocusStill,true);
  let cleanSticky=()=>{};
  const rebuild=()=>{
   frame=0;if(disposed)return;
   cleanSticky();
   const cleanups:(()=>void)[]=[],header=()=>document.querySelector('.site-header')?.getBoundingClientRect().bottom||124;
   for(const element of content.querySelectorAll<HTMLElement>(stickySelectors)){
    if(!element.offsetHeight)continue;
    const gallery=element.classList.contains('product-photo-card'),information=element.classList.contains('product-information');
    const story=element.classList.contains('scroll-watch-stage'),poster=element.classList.contains('collection-poster');
    if(story&&motionDisabled('pinned'))continue;
    if((poster||gallery)&&motionDisabled('stacking'))continue;
    if((story||poster)&&!matchMedia('(min-width:901px) and (min-height:701px)').matches)continue;
    if(information&&!matchMedia('(min-width:701px)').matches)continue;
    const parent=element.closest<HTMLElement>(gallery?'.product-photo-stack':information?'.product-layout':story?'.scroll-watch-story':poster?'.collection-features':'.bag-layout,.checkout-layout,.account-entry');
    if(!parent||parent.offsetHeight<=element.offsetHeight+12)continue;
    // A stacked summary would slide over the form and block taps on mobile.
    if(element.matches('.checkout-selection,.bag-summary')&&getComputedStyle(parent).flexDirection.startsWith('column'))continue;
    const original=element.style.translate;
    const offset=()=>information?Math.min(header()+12,innerHeight-element.offsetHeight-24):header()+(gallery?12+Number(element.style.getPropertyValue('--photo-index'))*7:poster&&element.previousElementSibling?34:18);
    // Individual translate preserves the existing perspective artwork and React's DOM.
    const update=(self:ScrollTrigger)=>{element.style.translate='0 '+Math.max(0,self.progress*(self.end-self.start))+'px'};
    const trigger=ScrollTrigger.create({trigger:element,start:()=> 'top top+='+offset(),endTrigger:parent,
     end:()=> 'bottom top+='+(offset()+element.offsetHeight),onUpdate:update,
     onRefreshInit:()=>{element.style.translate=original},onRefresh:update});
    cleanups.push(()=>{trigger.kill();element.style.translate=original});
   }
   cleanSticky=()=>cleanups.forEach(clean=>clean());
   ScrollTrigger.refresh();
  };
  const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(rebuild)};
  const resize=new ResizeObserver(schedule);resize.observe(content);
  const observeDetails=()=>content.querySelectorAll('.product-information,.product-layout,.bag-layout,.checkout-layout,.account-entry').forEach(element=>resize.observe(element));
  observeDetails();
  const changes=new MutationObserver(entries=>{
   if(entries.some(entry=>entry.type==='attributes'||[...entry.addedNodes,...entry.removedNodes].some(node=>node instanceof HTMLElement&&(node.matches(stickySelectors)||node.querySelector(stickySelectors))))){observeDetails();schedule()}
  });
  changes.observe(content,{childList:true,subtree:true,attributes:true,attributeFilter:['data-selected-sku']});
  const lock=()=>smoother.paused(Boolean(document.querySelector('dialog[open]')));
  const dialogs=new MutationObserver(lock);dialogs.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});lock();
  window.addEventListener('resize',schedule,{passive:true});content.addEventListener('load',schedule,true);
  document.fonts.ready.then(schedule);schedule();
  window.dispatchEvent(new Event('dm:scroll-ready'));
  return()=>{
   disposed=true;window.dispatchEvent(new Event('dm:scroll-teardown'));cancelAnimationFrame(frame);
   resize.disconnect();changes.disconnect();dialogs.disconnect();window.removeEventListener('resize',schedule);content.removeEventListener('load',schedule,true);
   window.removeEventListener('focusin',keepConsentFocusStill,true);
   cleanSticky();smoother.kill();delete html.dataset.scrollEngine;delete html.dataset.scrollSmoothing;
  };
 });
 return()=>media.revert();
}
