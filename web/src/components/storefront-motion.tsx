'use client';

import {useLayoutEffect} from 'react';
import {usePathname} from 'next/navigation';
import {attachStorefrontScroll} from '@/lib/storefront-scroll';
import {BrandReveal} from './brand-reveal';
import {useShop} from './shop';

export function StorefrontMotion() {
  const pathname = usePathname();
  const {t,arabic} = useShop();

  useLayoutEffect(()=>attachStorefrontScroll(),[pathname,arabic]);

  return <BrandReveal skipLabel={t('Skip intro', 'تخطي المقدمة')}/>;
}
