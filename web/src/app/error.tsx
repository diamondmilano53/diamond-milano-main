'use client';
import {useShop} from '@/components/shop';
export default function ErrorPage({reset}:{reset:()=>void}){const {t}=useShop();return <section className="container empty-state"><p className="eyebrow">DIAMOND MILANO</p><h1>{t('A moment, please.','لحظة من فضلك.')}</h1><p>{t('The collection could not load. Please try again or contact the store.','تعذّر تحميل المجموعة. يرجى المحاولة مجدداً أو التواصل مع المتجر.')}</p><button className="button" onClick={reset}>{t('Try again','حاول مجدداً')}</button></section>}
