'use client';
import Link from 'next/link';
import {Icon} from './icon';
import {useShop} from './shop';
import {availableStartingPrices} from '@/lib/launch-pricing';
export function LaunchStrip(){
 const {catalog,t,arabic}=useShop(),prices=availableStartingPrices(catalog.products);
 const number=(fils:number)=>new Intl.NumberFormat(arabic?'ar-KW':'en-KW',{maximumFractionDigits:3}).format(fils/1000);
 const lines=[
  prices.men!==null?t('Men’s watches from '+number(prices.men)+' KD','ساعات الرجال تبدأ من '+number(prices.men)+' د.ك'):null,
  prices.women!==null?t('Women’s watches from '+number(prices.women)+' KD','ساعات النساء تبدأ من '+number(prices.women)+' د.ك'):null,
 ].filter(Boolean);
 return <section id="launch-strip" className="launch-strip" aria-labelledby="launch-heading"><div className="container launch-strip-inner"><div><p id="launch-heading" className="launch-title">{t('Diamond Milano is now online','دايموند ميلانو الآن على الإنترنت')}</p>{lines.length>0&&<p className="launch-starting-prices">{lines.join(' · ')}</p>}<Link className="launch-delivery" href="/delivery"><Icon name="truck" size={18}/>{t('Free delivery across Kuwait','توصيل مجاني إلى جميع مناطق الكويت')}</Link></div><nav aria-label={t('Shop launch watches','تسوّق ساعات الإطلاق')}><Link className="button button-outline" href="/collection?gender=men">{t('Shop Men','تسوّق ساعات الرجال')}</Link><Link className="button button-outline" href="/collection?gender=women">{t('Shop Women','تسوّق ساعات النساء')}</Link></nav></div></section>
}
