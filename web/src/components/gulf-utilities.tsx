'use client';
import {useShop} from './shop';
import {Icon} from './icon';
import storeIdentity from '@/data/store-identity.json';

export function GulfTicker(){
 const {t}=useShop();
 const message=t('Free delivery across Kuwait · The launch sale is live','توصيل مجاني إلى جميع مناطق الكويت · عروض الإطلاق متاحة الآن');
 return <aside className="gulf-ticker" aria-label={t('Store information','معلومات المتجر')}><div className="gulf-ticker-window"><div className="gulf-ticker-track">{[0,1].map(copy=><div key={copy} aria-hidden={copy===1?true:undefined}>{[0,1,2].map(index=><span key={index} aria-hidden={index>0?true:undefined}>{message}</span>)}</div>)}</div></div></aside>
}
export function GulfWhatsApp(){const {t}=useShop();const primaryWhatsApp='https://wa.me/'+storeIdentity.customerCare.whatsapp.replace(/\D/g,'');return <a className="gulf-whatsapp" href={primaryWhatsApp} target="_blank" rel="noreferrer" aria-label={t('Customer care · Murtaza · WhatsApp +965 9553 6453','خدمة العملاء · مرتضى · واتساب +965 9553 6453')}><Icon name="message" size={21}/><span>{t('Customer care','خدمة العملاء')}</span></a>}
