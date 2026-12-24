'use client';
import type {ImgHTMLAttributes} from 'react';
import {useEffect,useRef} from 'react';
import {displayPhoto} from '@/lib/display-photos';
type Props=Omit<ImgHTMLAttributes<HTMLImageElement>,'src'|'srcSet'> & {src:string;fill?:boolean;priority?:boolean};
function originalFallback(photo:HTMLImageElement,src:string){
 if(photo.dataset.originalFor===src)return;
 photo.dataset.originalFor=src;photo.dataset.originalFallback='true';photo.removeAttribute('srcset');photo.src=src;
}
export function ResponsivePhoto({src,fill,priority,style,sizes,...props}:Props){
 const node=useRef<HTMLImageElement>(null);
 const image=displayPhoto(src);
 useEffect(()=>{const photo=node.current;if(!photo)return;if(photo.dataset.originalFor&&photo.dataset.originalFor!==src){delete photo.dataset.originalFallback;delete photo.dataset.originalFor}if(photo.complete&&!photo.naturalWidth)originalFallback(photo,src)},[src]);
 return <>
  {priority&&<link rel="preload" as="image" href={image.src} imageSrcSet={image.srcSet} imageSizes={sizes} fetchPriority="high"/>}
  {/* Exact, prebuilt WebP sizes are supplied directly; no runtime image service. */}
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img ref={node} {...props} {...image} sizes={sizes} loading={priority?'eager':props.loading||'lazy'} decoding="async" fetchPriority={priority?'high':props.fetchPriority}
   style={{...(fill?{position:'absolute',inset:0,width:'100%',height:'100%'} as const:{}),...style}}
   onError={event=>{originalFallback(event.currentTarget,src);props.onError?.(event)}}/>
 </>;
}
