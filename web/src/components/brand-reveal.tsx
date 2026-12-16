'use client';
import {useEffect, useId, useRef} from 'react';
import {motionDisabled} from '@/lib/motion-review';

const sessionKey = 'dm.brand-reveal.v1';

export function BrandReveal({skipLabel}: {skipLabel: string}) {
  const root = useRef<HTMLDialogElement>(null);
  const aperture = useRef<SVGGElement>(null);
  const cover = useRef<SVGRectElement>(null);
  const signature = useRef<SVGSVGElement>(null);
  const dismiss = useRef<() => void>(() => {});
  const id = useId().replaceAll(':', '');

  useEffect(() => {
    const element = root.current, mark = aperture.current, shade = cover.current, logo = signature.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!element || !mark || !shade || !logo || motion.matches || motionDisabled('logo')) return;
    try { if (sessionStorage.getItem(sessionKey)) return; } catch {}

    element.showModal();
    const {width, height} = element.getBoundingClientRect();
    const scale = Math.min(265, width * .62) / 143;
    const transform = (value: number) => `translate(${width / 2}px,${height / 2}px) scale(${value})`;
    const timing: KeyframeAnimationOptions = {duration: 2300, fill: 'both'};
    const reveal = mark.animate([
      {transform: transform(scale), offset: 0},
      {transform: transform(scale), offset: .21, easing: 'cubic-bezier(.65,0,.18,1)'},
      {transform: transform(Math.max(width, height) / 12), offset: 1},
    ], timing);
    const fade = shade.animate([{opacity: 1, offset: 0}, {opacity: 1, offset: .55}, {opacity: 0, offset: 1}], timing);
    const frost = element.animate([{backdropFilter: "blur(12px)", offset: 0}, {backdropFilter: "blur(12px)", offset: .4}, {backdropFilter: "blur(0px)", offset: 1}], timing);
    const signatureFade = logo.animate([{opacity: 1, offset: 0}, {opacity: 1, offset: .18}, {opacity: 0, offset: .35}, {opacity: 0, offset: 1}], timing);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      try { sessionStorage.setItem(sessionKey, 'seen'); } catch {}
      element.close();
      reveal.cancel(); fade.cancel(); frost.cancel(); signatureFade.cancel();
    };
    dismiss.current = finish;
    const timeout = setTimeout(finish, 2650);
    reveal.finished.then(finish, () => {});
    const preferenceChanged = () => { if (motion.matches) finish(); };
    motion.addEventListener('change', preferenceChanged);
    return () => {
      dismiss.current = () => {};
      clearTimeout(timeout);
      motion.removeEventListener('change', preferenceChanged);
      reveal.cancel(); fade.cancel(); frost.cancel(); signatureFade.cancel();
      element.close();
    };
  }, []);

  return <dialog className="brand-reveal" ref={root} aria-label="Diamond Milano"
    onCancel={event => {event.preventDefault(); dismiss.current();}}>
    <svg width="100%" height="100%" aria-hidden="true">
      <defs>
        <filter id={id + '-black'}><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
        <mask id={id + '-mask'} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <rect width="100%" height="100%" fill="white"/>
          <g ref={aperture}><image href="/brand.svg" x="-71.5" y="-29" width="143" height="58" filter={'url(#' + id + '-black)'}/></g>
        </mask>
      </defs>
      <rect ref={cover} width="100%" height="100%" fill="#f7f4ee" fillOpacity=".82" mask={'url(#' + id + '-mask)'}/>
    </svg>
    <svg ref={signature} className="brand-reveal-signature" width="265" height="108" viewBox="0 0 265 108" aria-hidden="true">
      <image href="/brand.svg" width="265" height="108"/>
    </svg>
    <button type="button" className="brand-reveal-skip" onClick={() => dismiss.current()}>{skipLabel} ↗</button>
  </dialog>;
}
