'use client';
import Link from 'next/link';
import {useShop} from '@/components/shop';
import {Icon} from '@/components/icon';
export default function NotFound(){const {t}=useShop();return <section className="container empty-state"><p className="eyebrow">DIAMOND MILANO</p><h1>{t('A different path.','لنجرّب طريقاً آخر.')}</h1><p>{t('This page or watch finish is not currently listed. Explore the collection to find another watch.','هذه الصفحة أو نسخة الساعة غير مدرجة حالياً. تصفّح المجموعة لاختيار ساعة أخرى.')}</p><Link className="button" href="/collection">{t('Explore the collection','استكشف المجموعة')}<Icon name="arrow" size={17}/></Link></section>}
