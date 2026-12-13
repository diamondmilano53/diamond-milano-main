import {useMemo} from 'react';
import {getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode} from 'libphonenumber-js/min';
import {useShop} from './shop';

export function parseCheckoutPhone(value:string, country:CountryCode){
 const normalized=value.trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)%16))
   .replace(/[\u200e\u200f\u061c]/g,'').replace(/[\s().-]/g,'').replace(/^00/,'+');
 if(!/^\+?\d{4,15}$/.test(normalized))return;
 const formatted=country==='KW'&&/^965\d{8}$/.test(normalized)?'+'+normalized:normalized;
 const phone=parsePhoneNumberFromString(formatted,{defaultCountry:country,extract:false});
 if(!phone?.isPossible()||phone.number.length<9||phone.number.length>16)return;
 if(phone.countryCallingCode==='965'&&phone.nationalNumber.length!==8)return;
 return phone;
}

type PhoneProps={
 country:CountryCode;
 onCountry:(country:CountryCode)=>void;
 error?:string;
};

export function CheckoutPhone({country,onCountry,error}:PhoneProps){
 const {t,arabic}=useShop();
 const options=useMemo(()=>{
  const locale=arabic?'ar':'en';
  const names=new Intl.DisplayNames([locale],{type:'region'});
  const collator=new Intl.Collator(locale);
  return getCountries().map(code=>({code,label:names.of(code)||code,dial:getCountryCallingCode(code)}))
   .sort((a,b)=>Number(b.code==='KW')-Number(a.code==='KW')||collator.compare(a.label,b.label));
 },[arabic]);
 return <div className="checkout-phone full-field">
  <label htmlFor="checkout-phone">{t('WhatsApp / phone','الهاتف / واتساب')} *</label>
  <div className="checkout-phone-row" dir="ltr">
   <select id="checkout-phone-country" aria-label={t('Country calling code','رمز الاتصال الدولي')}
     value={country} onChange={event=>onCountry(event.target.value as CountryCode)}>
    {options.map(({code,label,dial})=><option key={code} value={code}>+{dial} {label}</option>)}
   </select>
   <input id="checkout-phone" name="phone" dir="ltr" type="tel" autoComplete="tel-national"
    maxLength={32} required aria-invalid={Boolean(error)} aria-describedby="checkout-phone-error"
    onBlur={event=>{
     const input=event.currentTarget;
     const parsed=parseCheckoutPhone(input.value,country);
     if(parsed?.country){
      onCountry(parsed.country);
      input.value=parsed.nationalNumber;
     }
    }}/>
  </div>
  <span id="checkout-phone-error" className="field-error">{error}</span>
 </div>;
}
