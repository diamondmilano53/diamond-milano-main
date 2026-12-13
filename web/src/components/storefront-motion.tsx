'use client';

import {useEffect,useLayoutEffect} from 'react';
import {usePathname} from 'next/navigation';
import {attachStorefrontScroll} from '@/lib/storefront-scroll';
import {BrandReveal} from './brand-reveal';
import {useShop} from './shop';
import {isMotionReview,prepareMotionReview} from '@/lib/motion-review';

export function StorefrontMotion() {
  const pathname = usePathname();
  const {t,arabic} = useShop();

  useLayoutEffect(()=>{prepareMotionReview();return attachStorefrontScroll()},[pathname,arabic]);
  useEffect(()=>{
   if(!isMotionReview())return;
   const target=new URLSearchParams(location.search).get('motion-focus');
   if(!target||!/^[a-z0-9-]+$/.test(target))return;
   const timer=window.setTimeout(()=>document.getElementById(target)?.scrollIntoView({block:'start',behavior:'instant'}),1000);
   return()=>clearTimeout(timer);
  },[pathname]);

  return <BrandReveal skipLabel={t('Skip intro', 'تخطي المقدمة')}/>;
}
