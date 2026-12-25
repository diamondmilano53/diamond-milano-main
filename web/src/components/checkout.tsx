'use client';
import Link from 'next/link';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {useShop} from './shop';
import {Icon} from './icon';
import type {CountryCode} from 'libphonenumber-js/min';
import {CheckoutPhone,parseCheckoutPhone} from './checkout-phone';
import {CheckoutPlace} from './checkout-place';
import {brandLabel,productTitle,priceLabel,watchImage,subtotalLabel} from '@/lib/catalogue';
import {pendingCheckoutKey,clearCheckoutKey} from '@/lib/checkout-request';
import paymentMethods from '@/data/checkout-payments.json';
import './checkout-payment.css';
import {readApiJson,StoreConnectionError} from '@/lib/api-response';

export const checkoutFields=[
 ['fullName','Full name','الاسم الكامل','name',100,true],
 ['phone','WhatsApp / phone','الهاتف / واتساب','tel',32,true],
 ['email','Email (optional)','البريد الإلكتروني (اختياري)','email',120,false],
 ['country','Country','الدولة','country-name',60,true],
 ['city','Governorate / city','المحافظة / المدينة','address-level1',80,true],
 ['area','Area','المنطقة','address-level2',80,true],
 ['block','Block / district','القطعة / الحي','off',40,true],
 ['street','Street','الشارع','address-line1',120,true],
 ['building','Building / house','المبنى / المنزل','address-line2',60,true],
 ['floor','Floor (optional)','الطابق (اختياري)','off',30,false],
 ['unit','Apartment (optional)','الشقة (اختياري)','off',30,false],
 ['postal','Postal code (optional)','الرمز البريدي (اختياري)','postal-code',20,false],
 ['notes','Landmark or delivery notes (optional)','معلم قريب أو ملاحظات التوصيل (اختياري)','off',300,false]
] as const;
const addressGroups = [
  ['contact',checkoutFields.slice(0,3)],
  ['delivery',checkoutFields.slice(3,9)],
  ['optional',checkoutFields.slice(9)]
] as const;

function clean(value:FormDataEntryValue|null){return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').trim():''}
type OrderItem={quantity:number;name:string;sku:string;finish:[string,string];price:string|null;image?:string;productPath?:string};

export function Checkout(){
 const {catalog,cart,t,arabic,primaryWhatsApp,secondaryWhatsApp}=useShop();
 const [errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[complete,setComplete]=useState(false),[message,setMessage]=useState(''),[reference,setReference]=useState('');
 const requestKey=useRef(''),messageBox=useRef<HTMLTextAreaElement>(null),formRef=useRef<HTMLFormElement>(null),startedEditing=useRef(false),submitting=useRef(false);
 const [saveDetails,setSaveDetails]=useState(true);
 const [paymentPreference,setPaymentPreference]=useState(paymentMethods.default);
 const [phoneCountry,setPhoneCountry]=useState<CountryCode>('KW');
 const [starting,setStarting]=useState(false);
 useEffect(()=>{if(!busy)return;const timer=setTimeout(()=>setStarting(true),12000);return()=>clearTimeout(timer);},[busy]);
 useEffect(()=>{
  let active=true;
  async function fillProfile(){
   try{
    const session=await fetch('/api/storefront/auth/session',{credentials:'same-origin'}).then(r=>r.json());if(session.kind!=='customer')return;
    const response=await fetch('/api/account/me',{credentials:'same-origin'});if(!response.ok)return;const {customer,address}=await response.json();
    if(!active||startedEditing.current||!formRef.current)return;
    const a=address||{},values={fullName:customer.name,phone:customer.phone,email:customer.contact_email||customer.email,country:a.country,city:a.region,area:a.area,block:a.block,street:a.street,building:a.building,floor:a.floor,unit:a.apartment,postal:a.postal_code,notes:a.notes};
    for(const [key,value] of Object.entries(values)){
     const input=formRef.current.elements.namedItem(key);
     if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||typeof value!=='string'||!value)continue;
     const parsed=key==='phone'?parseCheckoutPhone(value,'KW'):undefined;
     if(parsed?.country){setPhoneCountry(parsed.country);input.value=parsed.nationalNumber}
     else input.value=value;
    }
   }catch{/* Guest checkout remains available when profile loading fails. */}
  }
  void fillProfile();return()=>{active=false};
 },[]);
 const lines=cart.map(line=>({line,watch:catalog.products.find(p=>p.id===line.productId)}));
 const subtotal=subtotalLabel(lines.map(({line,watch})=>({price:watch?.variants[line.variant]?.price,quantity:line.quantity})),arabic);
 const usable=lines.length>0&&lines.every(({line,watch})=>{const finish=watch?.variants[line.variant];return watch?.published!==false&&watch?.stockStatus!=='OUT_OF_STOCK'&&finish&&finish.active!==false&&(finish.stock==null||finish.stock>=line.quantity)});
 return <div className="container checkout-page">
  <header className="page-heading"><h1>{complete?t('Order request saved','تم حفظ طلبك'):t('Checkout','إتمام الطلب')}</h1><p>{complete?t('Your order request is saved. Send the message below to arrange payment and delivery.','حُفظ طلبك. أرسل الرسالة أدناه لترتيب الدفع والتوصيل.'):t('Enter your contact and delivery details. Our team will confirm your selection and arrange payment on WhatsApp.','أدخل بيانات التواصل والتوصيل. يؤكّد فريقنا اختيارك ويرتّب الدفع عبر واتساب.')}</p></header>
  {complete?<section className="checkout-complete">
   <span className="complete-icon"><Icon name="check" size={32}/></span><h2>{t('Continue on WhatsApp','تابع عبر واتساب')}</h2><p className="order-reference">{reference}</p><p>{t('Review your details, then open WhatsApp and press Send. Your order will be confirmed after our team checks availability and payment.','راجع بياناتك ثم افتح واتساب واضغط إرسال. يُؤكَّد طلبك بعد مراجعة فريقنا للتوافر والدفع.')}</p>
   <textarea ref={messageBox} className="order-message" aria-label={t('Your WhatsApp order message','رسالة طلب واتساب')} readOnly value={message} rows={12}/>
   <div className="checkout-review-actions"><a className="button" id="checkout-whatsapp" href={primaryWhatsApp+(encodeURIComponent(message).length<7500?'?text='+encodeURIComponent(message):'')} target="_blank" rel="noreferrer">{t('Continue on WhatsApp','تابع عبر واتساب')} ↗</a><button className="button button-outline" onClick={async()=>{try{await navigator.clipboard.writeText(message);setErrors({copy:t('Message copied.','نُسخت الرسالة.')})}catch{messageBox.current?.select();setErrors({copy:t('Select and copy the message.','حدّد الرسالة وانسخها.')})}}}>{t('Copy message','انسخ الرسالة')}</button>{secondaryWhatsApp&&<a className="text-link" href={secondaryWhatsApp+(encodeURIComponent(message).length<7500?'?text='+encodeURIComponent(message):'')} target="_blank" rel="noreferrer">{t('Use our second WhatsApp','استخدم واتساب الثاني')} ↗</a>}</div>
   {encodeURIComponent(message).length>=7500&&<p>{t('Copy this longer message and paste it in WhatsApp.','انسخ هذه الرسالة الطويلة والصقها في واتساب.')}</p>}<p role="status">{errors.copy}</p><Link className="text-link" href="/collection">{t('Continue shopping','تابع التسوّق')}<Icon name="arrow" size={17}/></Link>
  </section>:!usable?<div className="empty-state"><h2>{t('Review your bag.','راجع حقيبتك.')}</h2><p>{t('Choose an available finish and quantity before continuing.','اختر لوناً وكمية متاحين قبل المتابعة.')}</p><Link className="button" href="/cart">{t('Return to your bag','العودة إلى الحقيبة')}</Link></div>:<div className="checkout-layout">
   <form className="checkout-form" ref={formRef} onInput={()=>{startedEditing.current=true}} onSubmit={async event=>{
    event.preventDefault();if(submitting.current)return;const form=event.currentTarget,values=new FormData(form),details:Record<string,string|boolean>={},issues:Record<string,string>={};
    for(const [key,,,,max,required] of checkoutFields){const value=clean(values.get(key));details[key]=value;if(required&&!value||value.length>max||key==='fullName'&&value.length<2)issues[key]=t('Please check this field.','يرجى مراجعة هذا الحقل.')}
    const profileNotes=String(details.notes||''),giftMessage=clean(values.get('giftMessage'));
    const selectedPayment=clean(values.get('paymentPreference'));if(!paymentMethods.options.some(option=>option.code===selectedPayment))issues.paymentPreference=t('Choose a payment method.','اختر طريقة الدفع.');
    if(giftMessage.length>200)issues.giftMessage=t('Keep your gift message within 200 characters.','اجعل رسالة الهدية في حدود 200 حرف.');
    const combinedNotes=[String(details.notes||''),giftMessage?t('Gift message: ','رسالة الهدية: ')+giftMessage:''].filter(Boolean).join(' | ');
    if(combinedNotes.length>300)issues.notes=t('Keep delivery notes and the gift message within 300 characters together.','اجعل ملاحظات التوصيل ورسالة الهدية في حدود 300 حرف معاً.');else details.notes=combinedNotes;
    details.consent=values.get('consent')==='on';if(!details.consent)issues.consent=t('Please agree before continuing.','يرجى الموافقة قبل المتابعة.');
    const phone=parseCheckoutPhone(String(details.phone),phoneCountry);
    if(phone)details.phone=phone.number;
    else issues.phone=t('Check the country code and phone number.','تحقّق من رمز الدولة ورقم الهاتف.');
    setErrors(issues);if(Object.keys(issues).length){form.querySelector<HTMLInputElement>('[name="'+Object.keys(issues)[0]+'"]')?.focus();return}
    submitting.current=true;setStarting(false);setBusy(true);try{
     requestKey.current||=pendingCheckoutKey();const response=await fetch('/api/storefront/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({details,items:cart,requestKey:requestKey.current,saveDetails,profileNotes,paymentPreference:selectedPayment}),signal:AbortSignal.timeout(120000)}),order=await readApiJson(response);
     if(!response.ok){if(response.status>=500||order.error?.code==='STORE_UNAVAILABLE')throw new StoreConnectionError();const message=typeof order.error==='string'?order.error:order.error?.message||t('Please try again.','يرجى المحاولة مجدداً.');const translated=Object.values(paymentMethods.errors).find(pair=>pair[0]===message);throw new Error(translated?.[arabic?1:0]||message);}
     const savedPayment=paymentMethods.options.find(option=>option.code===order.paymentPreference);
     const paymentLines=savedPayment?[t('Requested payment: ','طريقة الدفع المطلوبة: ')+savedPayment.label[arabic?1:0],savedPayment.message[arabic?1:0]]:[];
     const text=[t('Diamond Milano · Order request','دايموند ميلانو · طلب شراء'),order.id,'',...order.items.flatMap((item:OrderItem)=>[item.quantity+' × '+item.name+' | '+item.sku+' | '+item.finish[arabic?1:0]+(item.price==null?t(' | Price to confirm',' | السعر للتأكيد'):' | KWD '+item.price),...(item.productPath?[t('Watch: ','الساعة: ')+new URL(item.productPath,window.location.origin).href]:[]),...(item.image?[t('Photo: ','الصورة: ')+new URL(item.image,window.location.origin).href]:[]),'']),'',...checkoutFields.map(([key,en,ar])=>details[key]?t(en,ar)+': '+details[key]:'').filter(Boolean),'',...paymentLines,'',t('Free delivery across Kuwait','توصيل مجاني إلى جميع مناطق الكويت'),t('Please confirm availability, final total, delivery and payment. Payment is pending.','يرجى تأكيد التوافر والمبلغ النهائي والتوصيل وطريقة الدفع. الدفع قيد الانتظار.')].join('\n');
     clearCheckoutKey();setMessage(text);setReference(order.id);setComplete(true);
     const outgoing=encodeURIComponent(text).length<7500?text:[t('Diamond Milano · Order request','دايموند ميلانو · طلب شراء'),order.id,details.fullName,details.phone,...paymentLines,t('The complete order, exact watch photos and delivery details are saved for the store here:','حُفظ الطلب الكامل وصور الساعات وبيانات التوصيل للمتجر هنا:'),window.location.origin+'/admin/diamond-milano?view=orders&order='+encodeURIComponent(order.id),t('Free delivery across Kuwait','توصيل مجاني إلى جميع مناطق الكويت'),t('Please confirm availability, the total and payment.','يرجى تأكيد التوافر والمبلغ والدفع.')].join('\n');
     window.location.assign(primaryWhatsApp+'?text='+encodeURIComponent(outgoing));
    }catch(error){const uncertain=error instanceof StoreConnectionError||error instanceof TypeError||error instanceof DOMException||error instanceof SyntaxError;setErrors({form:uncertain?t('We could not confirm the result. Keep this page open and retry; the same request number is reused.','تعذّر تأكيد النتيجة. أبقِ هذه الصفحة مفتوحة وأعد المحاولة؛ يُستخدم رمز الطلب نفسه.'):error instanceof Error?error.message:t('Please try again.','يرجى المحاولة مجدداً.')})}finally{submitting.current=false;setBusy(false)}
   }}>
    <p className="small muted">{t('Fields marked * are required.','الحقول المميّزة بعلامة * مطلوبة.')}</p>
    {addressGroups.map(([section,fields])=><fieldset key={section} className="checkout-group">
     <legend>{section==='contact'?t('Contact details','بيانات التواصل'):section==='delivery'?t('Delivery address','عنوان التوصيل'):t('Additional address details (optional)','تفاصيل العنوان الإضافية (اختياري)')}</legend>
     <div className="checkout-fields">{fields.map(([key,en,ar,autocomplete,max,required])=>{
      if(key==='phone')return <CheckoutPhone key={key} country={phoneCountry} onCountry={setPhoneCountry} error={errors.phone}/>;
      if(key==='city'||key==='area')return <CheckoutPlace key={key} field={key} label={t(en,ar)} error={errors[key]}/>;
      const id='checkout-'+key;
      return <label className={['notes','fullName','country','email'].includes(key)?'full-field':''} key={key} htmlFor={id}>
       {t(en,ar)}{required?' *':''}
       {key==='notes'?<textarea id={id} name={key} maxLength={max} autoComplete={autocomplete}/>:
        <input id={id} name={key} dir={key==='email'?'ltr':'auto'} required={required} aria-required={required}
         type={key==='email'?'email':'text'} minLength={key==='fullName'?2:undefined} maxLength={max}
         autoComplete={autocomplete} defaultValue={key==='country'?'Kuwait':''} aria-invalid={Boolean(errors[key])} aria-describedby={id+'-error'}/>}
       <span id={id+'-error'} className="field-error">{errors[key]}</span>
      </label>;
     })}</div>
    </fieldset>)}
    <fieldset className="checkout-group checkout-payment" disabled={busy} aria-describedby="checkout-payment-notice checkout-paymentPreference-error"><legend>{t('Payment preference','طريقة الدفع المفضّلة')} *</legend><div className="checkout-payment-options">{paymentMethods.options.map(option=><label className="checkout-payment-option" key={option.code}><input type="radio" name="paymentPreference" aria-labelledby={'payment-'+option.code+'-label'} aria-describedby={'payment-'+option.code+'-description'} value={option.code} checked={paymentPreference===option.code} onChange={()=>setPaymentPreference(option.code)} required/><span><strong id={'payment-'+option.code+'-label'}>{option.label[arabic?1:0]}</strong><small id={'payment-'+option.code+'-description'}>{option.description[arabic?1:0]}</small></span></label>)}</div><p className="checkout-payment-notice" id="checkout-payment-notice">{paymentMethods.notice[arabic?1:0]}</p><p className="field-error" id="checkout-paymentPreference-error">{errors.paymentPreference}</p></fieldset>
    <label className="checkout-gift-message" htmlFor="checkout-giftMessage">{t('Gift message (optional)','رسالة الهدية (اختياري)')}<textarea id="checkout-giftMessage" name="giftMessage" maxLength={200} aria-describedby="checkout-giftMessage-error"/><span className="field-error" id="checkout-giftMessage-error">{errors.giftMessage}</span></label>
    <label className="checkout-save-details"><input type="checkbox" checked={saveDetails} onChange={event=>setSaveDetails(event.target.checked)}/>{t("Save my details in my account for next time on this device.","احفظ بياناتي في حسابي للطلبات القادمة على هذا الجهاز.")}</label><p className="checkout-privacy">{t('Your details are saved securely with your order so our team can arrange payment and delivery.','تُحفظ بياناتك بأمان مع طلبك ليتمكّن فريقنا من ترتيب الدفع والتوصيل.')}</p><label className="checkout-consent"><input type="checkbox" name="consent" required aria-describedby="consent-error"/>{t('I agree to share my contact and delivery details with Diamond Milano to process my order and contact me on WhatsApp.','أوافق على مشاركة بيانات التواصل والتوصيل مع دايموند ميلانو لمعالجة طلبي والتواصل معي عبر واتساب.')}</label><p id="consent-error" className="field-error">{errors.consent}</p><p className="field-error" role="alert">{errors.form}</p>
    <p role="status" aria-live="polite">{busy?(starting?t('The store is starting up. Please keep this page open while your request is submitted.','المتجر قيد التشغيل. يرجى إبقاء الصفحة مفتوحة أثناء إرسال طلبك.'):t('Submitting your order request…','جارٍ إرسال طلبك…')):''}</p>
    <button className="button wide" disabled={busy} type="submit">{busy?t('Submitting…','جارٍ الإرسال…'):t('Order on WhatsApp','اطلب عبر واتساب')}<Icon name="arrow" size={18}/></button>
   </form>
   <aside className="checkout-selection"><h2>{t("Order Summary","ملخص الطلب")}</h2>{lines.map(({line,watch})=>watch&&<div className="checkout-item" key={line.productId+':'+line.variant}><Image src={catalog.details[watch.variants[line.variant].images[0]]?.cardImage||watchImage(catalog,watch,line.variant)} width={58} height={72} alt="" unoptimized/><div><h3>{productTitle(watch,watch.variants[line.variant],arabic)}</h3><p>{brandLabel(watch.variants[line.variant],arabic)}</p><p>{watch.variants[line.variant].dial[arabic?1:0]}</p><p className="small"><bdi>{watch.variants[line.variant].sku}</bdi> · {t('Qty','الكمية')} {line.quantity}</p></div><strong><bdi>{priceLabel(watch.variants[line.variant],arabic)}</bdi></strong></div>)}<dl className="checkout-totals"><div><dt>{t('Items subtotal','مجموع القطع')}</dt><dd><bdi>{subtotal}</bdi></dd></div><div><dt>{t('Delivery across Kuwait','التوصيل داخل الكويت')}</dt><dd>{t('Free','مجاني')}</dd></div><div className="commerce-summary-total"><dt>{t('Order request total','مجموع طلب الشراء')}</dt><dd><bdi>{subtotal}</bdi></dd></div></dl><nav className="commerce-policy-links" aria-label={t('Order information','معلومات الطلب')}><Link href="/delivery">{t('Delivery','التوصيل')}</Link><Link href="/returns">{t('Returns','الإرجاع')}</Link></nav><p className="small muted">{t('We confirm your final total and arrange your chosen payment method on WhatsApp. No payment is taken here.','نؤكّد المبلغ النهائي ونرتّب طريقة الدفع التي اخترتها عبر واتساب. لا يتم تحصيل أي مبلغ هنا.')}</p><Link className="text-link" href="/cart">{t('Edit your bag','عدّل حقيبتك')}</Link></aside>
  </div>}
 </div>
}
