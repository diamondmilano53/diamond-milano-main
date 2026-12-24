'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Icon } from './icon';
import { useShop } from './shop';
import {ResponsivePhoto} from './responsive-photo';

type GalleryPhoto={src:string;label:string;width:number;height:number;studio:boolean};
export function PhotoViewer({ src, label, sku, width, height, studio, stack=[] }: {
  src: string; label: string; sku: string; width: number; height: number; studio: boolean;
  stack?:GalleryPhoto[];
}) {
  const { t } = useShop();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x:number; y:number; left:number; top:number } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [active,setActive]=useState<GalleryPhoto|null>(null);
  const primary={src,label,width,height,studio},shown=active||primary;
  function toggleZoom() {
    setZoomed(!zoomed);
    requestAnimationFrame(() => {
      const box = frame.current;
      if (box) box.scrollTo({left:(box.scrollWidth-box.clientWidth)/2, top:(box.scrollHeight-box.clientHeight)/2, behavior:'instant'});
    });
  }
  return <>
    <div className="product-photo-stack" data-gallery-count={stack.length+1}>{[primary,...stack].map((image,index)=><div className="product-photo-card" key={image.src} style={{'--photo-index':index} as React.CSSProperties}>
      <button className={index===0?'product-main-photo':'product-stack-photo'} ref={index===0?trigger:undefined} aria-label={t('Zoom photograph of ', 'كبّر صورة ')+image.label}
        onClick={event=>{trigger.current=event.currentTarget;setActive(image);setZoomed(false);dialog.current?.showModal();frame.current?.scrollTo(0,0)}}>
        <ResponsivePhoto src={image.src} alt={image.label} fill priority={index===0} sizes="(max-width:768px) 94vw, 53vw"/>
        <span className="zoom-hint"><Icon name="zoom" size={18}/>{t('Enlarge','تكبير')}</span>
      </button>
    </div>)}</div>
    <dialog ref={dialog} className="photo-viewer" aria-label={t('Watch photograph zoom','تكبير صورة الساعة')}
      onClose={()=>{setActive(null);trigger.current?.focus({preventScroll:true})}}>
      <div className="viewer-tools"><div><p className="eyebrow"><bdi>{sku}</bdi></p><strong>{shown.label}</strong></div>
        <button type="button" onClick={toggleZoom} aria-pressed={zoomed} className="viewer-scale">{zoomed?t('Fit image','عرض الصورة كاملة'):t('Zoom in','تكبير')}</button>
        <button className="icon-button" aria-label={t('Close zoom','أغلق التكبير')} onClick={()=>dialog.current?.close()}><Icon name="close"/></button>
      </div>
      <div ref={frame} className="viewer-frame" data-zoomed={zoomed} tabIndex={0} dir="ltr"
        aria-label={t('Watch image. Use arrow keys to pan when enlarged.','صورة الساعة. استخدم الأسهم للتحريك عند التكبير.')}
        onPointerDown={e=>{if(!zoomed||e.pointerType!=='mouse'||e.button!==0)return;const el=e.currentTarget;drag.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture(e.pointerId)}}
        onLostPointerCapture={()=>{drag.current=null}}
        onPointerMove={e=>{const start=drag.current;if(start)e.currentTarget.scrollTo({left:start.left+start.x-e.clientX,top:start.top+start.y-e.clientY,behavior:'instant'})}}>
        {active&&<div><Image src={shown.src} width={shown.width} height={shown.height} alt={shown.label} draggable={false} unoptimized/></div>}
      </div>
    </dialog>
  </>;
}
