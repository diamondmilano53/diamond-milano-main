import settings from '@/data/motion-settings.json';
// The approved mix applies everywhere. Local review URLs can compare alternatives.
export const motionEffects=['smooth','logo','video','parallax','pinned','reveal','zoom','sideways','arc','emblem','stacking','focus','demo'] as const;
export type MotionEffect=typeof motionEffects[number];
let cachedSearch:string|undefined;
let disabled=new Set<string>();
const approvedDisabled=new Set<string>(settings.disabled);
export const approvedMotionAttributes=Object.fromEntries(motionEffects.map(key=>['data-review-'+key,approvedDisabled.has(key)?'off':'on']));
export function isMotionReview(){
 return typeof window!=='undefined'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('animation-review')==='1';
}
export function motionDisabled(effect:MotionEffect){
 if(!isMotionReview())return approvedDisabled.has(effect);
 if(cachedSearch!==location.search){cachedSearch=location.search;disabled=new Set((new URLSearchParams(location.search).get('motion-off')||'').split(',').filter(key=>motionEffects.includes(key as MotionEffect)))}
 return disabled.has(effect);
}
export function prepareMotionReview(){
 for(const key of motionEffects)document.documentElement.setAttribute('data-review-'+key,motionDisabled(key)?'off':'on');
 if(!isMotionReview())return;
 const params=new URLSearchParams(location.search);
 if(params.get('motion-replay')==='1')sessionStorage.removeItem('dm.brand-reveal.v1');
 else sessionStorage.setItem('dm.brand-reveal.v1','seen');
}
