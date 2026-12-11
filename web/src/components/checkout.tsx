'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useShop} from './shop';
import {Icon} from './icon';
import {priceLabel} from '@/lib/catalogue';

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
 ['notes','Delivery notes (optional)','ملاحظات التوصيل (اختياري)','off',300,false]
] as const;
function clean(value:FormDataEntryValue|null){return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').trim():''}
type OrderItem={quantity:number;name:string;sku:string;finish:[string,string];price:string|null};

export function Checkout(){
 const {catalog,cart,t,arabic,primaryWhatsApp,secondaryWhatsApp}=useShop();
 const [errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[complete,setComplete]=useState(false),[message,setMessage]=useState(''),[reference,setReference]=useState('');
 const requestKey=useRef(''),messageBox=useRef<HTMLTextAreaElement>(null),formRef=useRef<HTMLFormElement>(null),startedEditing=useRef(false);
 useEffect(()=>{
  let active=true;
  async function fillProfile(){
   try{
    const session=await fetch('/api/storefront/auth/session',{credentials:'same-origin'}).then(r=>r.json());if(session.kind!=='customer')return;
    const response=await fetch('/api/account/me',{credentials:'same-origin'});if(!response.ok)return;const {customer,address}=await response.json();
    if(!active||startedEditing.current||!formRef.current)return;
    const a=address||{},values={fullName:customer.name,phone:customer.phone,email:customer.email,country:a.country,city:a.region,area:a.area,block:a.block,street:a.street,building:a.building,floor:a.floor,unit:a.apartment,postal:a.postal_code};
    for(const [key,value] of Object.entries(values)){const input=formRef.current.elements.namedItem(key);if(input instanceof HTMLInputElement&&typeof value==='string'&&value)input.value=value}
   }catch{/* Guest checkout remains available when profile loading fails. */}
  }
  void fillProfile();return()=>{active=false};
 },[]);
 const lines=cart.map(line=>({line,watch:catalog.products.find(p=>p.id===line.productId)}));
 const usable=lines.length>0&&lines.every(({line,watch})=>{const finish=watch?.variants[line.variant];return finish&&finish.active!==false&&(finish.stock==null||finish.stock>=line.quantity)});
 return <div className="container checkout-page">
  <header className="page-heading"><p className="eyebrow">{t('YOUR ORDER','طلبك')}</p><h1>{complete?t('One step closer.','أقرب بخطوة.'):t('The finishing details.','التفاصيل الأخيرة.')}</h1><p>{complete?t('Your order has been saved. Send the message below to arrange payment and delivery.','حُفظ طلبك. أرسل الرسالة أدناه لترتيب الدفع والتوصيل.'):t('Enter your contact and delivery details. Our team will confirm your selection and arrange payment on WhatsApp.','أدخل بيانات التواصل والتوصيل. يؤكّد فريقنا اختيارك ويرتّب الدفع عبر واتساب.')}</p></header>
  {complete?<section className="checkout-complete">
   <span className="complete-icon"><Icon name="check" size={32}/></span><h2>{t('Your order is saved.','حُفظ طلبك.')}</h2><p className="order-reference">{reference}</p><p>{t('Review your details, then open WhatsApp and press Send. Your order will be confirmed after our team checks availability and payment.','راجع بياناتك ثم افتح واتساب واضغط إرسال. يُؤكَّد طلبك بعد مراجعة فريقنا للتوافر والدفع.')}</p>
   <textarea ref={messageBox} className="order-message" aria-label={t('Your WhatsApp order message','رسالة طلب واتساب')} readOnly value={message} rows={12}/>
   <div className="checkout-review-actions"><a className="button" id="checkout-whatsapp" href={primaryWhatsApp+(encodeURIComponent(message).length<7500?'?text='+encodeURIComponent(message):'')} target="_blank" rel="noreferrer">{t('Continue on WhatsApp','تابع عبر واتساب')} ↗</a><button className="button button-outline" onClick={async()=>{try{await navigator.clipboard.writeText(message);setErrors({copy:t('Message copied.','نُسخت الرسالة.')})}catch{messageBox.current?.select();setErrors({copy:t('Select and copy the message.','حدّد الرسالة وانسخها.')})}}}>{t('Copy message','انسخ الرسالة')}</button><a className="text-link" href={secondaryWhatsApp+(encodeURIComponent(message).length<7500?'?text='+encodeURIComponent(message):'')} target="_blank" rel="noreferrer">{t('Use our second WhatsApp','استخدم واتساب الثاني')} ↗</a></div>
   {encodeURIComponent(message).length>=7500&&<p>{t('Copy this longer message and paste it in WhatsApp.','انسخ هذه الرسالة الطويلة والصقها في واتساب.')}</p>}<p role="status">{errors.copy}</p><Link className="text-link" href="/collection">{t('Continue shopping','تابع التسوّق')}<Icon name="arrow" size={17}/></Link>
  </section>:!usable?<div className="empty-state"><h2>{t('Review your bag.','راجع حقيبتك.')}</h2><p>{t('Choose an available finish and quantity before continuing.','اختر لوناً وكمية متاحين قبل المتابعة.')}</p><Link className="button" href="/cart">{t('Return to your bag','العودة إلى الحقيبة')}</Link></div>:<div className="checkout-layout">
   <form className="checkout-form" ref={formRef} onInput={()=>{startedEditing.current=true}} onSubmit={async event=>{
    event.preventDefault();if(busy)return;const form=event.currentTarget,values=new FormData(form),details:Record<string,string|boolean>={},issues:Record<string,string>={};
    for(const [key,,,,max,required] of checkoutFields){const value=clean(values.get(key));details[key]=value;if(required&&!value||value.length>max||key==='fullName'&&value.length<2)issues[key]=t('Please check this field.','يرجى مراجعة هذا الحقل.')}
    details.consent=values.get('consent')==='on';if(!details.consent)issues.consent=t('Please agree before continuing.','يرجى الموافقة قبل المتابعة.');
    const phone=String(details.phone).replace(/[٠-٩]/g,n=>String(n.charCodeAt(0)-1632)).replace(/[۰-۹]/g,n=>String(n.charCodeAt(0)-1776));if(!/^\+?[\d ().-]+$/.test(phone)||phone.replace(/\D/g,'').length<8||phone.replace(/\D/g,'').length>15)issues.phone=t('Enter a valid phone number.','أدخل رقم هاتف صحيحاً.');
    setErrors(issues);if(Object.keys(issues).length){form.querySelector<HTMLInputElement>('[name="'+Object.keys(issues)[0]+'"]')?.focus();return}
    setBusy(true);try{
     requestKey.current||=crypto.randomUUID();const response=await fetch('/api/storefront/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({details,items:cart,requestKey:requestKey.current})}),order=await response.json();
     if(!response.ok)throw new Error(typeof order.error==='string'?order.error:order.error?.message||t('Please try again.','يرجى المحاولة مجدداً.'));
     const text=['Diamond Milano · Order',order.id,'',...order.items.map((item:OrderItem)=>item.quantity+' × '+item.name+' | '+item.sku+' | '+item.finish[arabic?1:0]+(item.price==null?' | Price to confirm':' | KWD '+item.price)),'',...checkoutFields.map(([key,en])=>details[key]?en+': '+details[key]:'').filter(Boolean),'','Please confirm availability, final total, delivery and payment. Payment is pending.'].join('\n');
     setMessage(text);setReference(order.id);setComplete(true);form.reset();
    }catch(error){setErrors({form:error instanceof Error?error.message:'Please try again.'})}finally{setBusy(false)}
   }}>
    <h2>{t('Contact & delivery','التواصل والتوصيل')}</h2><p className="small muted">{t('Fields marked * are required.','الحقول المميّزة بعلامة * مطلوبة.')}</p>
    <div className="checkout-fields">{checkoutFields.map(([key,en,ar,autocomplete,max,required])=><label className={['notes','fullName'].includes(key)?'full-field':''} key={key} htmlFor={'checkout-'+key}>{t(en,ar)}{required?' *':''}{key==='notes'?<textarea id={'checkout-'+key} name={key} maxLength={max} autoComplete={autocomplete}/>:<input id={'checkout-'+key} name={key} required={required} aria-required={required} type={key==='phone'?'tel':key==='email'?'email':'text'} minLength={key==='fullName'?2:undefined} maxLength={max} autoComplete={autocomplete} defaultValue={key==='country'?'Kuwait':''} aria-invalid={Boolean(errors[key])} aria-describedby={'checkout-'+key+'-error'}/>}<span id={'checkout-'+key+'-error'} className="field-error">{errors[key]}</span></label>)}</div>
    <p className="checkout-privacy">{t('Your details are saved securely with your order so our team can arrange payment and delivery.','تُحفظ بياناتك بأمان مع طلبك ليتمكّن فريقنا من ترتيب الدفع والتوصيل.')}</p><label className="checkout-consent"><input type="checkbox" name="consent" required aria-describedby="consent-error"/>{t('I agree to share my contact and delivery details with Diamond Milano to process my order and contact me on WhatsApp.','أوافق على مشاركة بيانات التواصل والتوصيل مع دايموند ميلانو لمعالجة طلبي والتواصل معي عبر واتساب.')}</label><p id="consent-error" className="field-error">{errors.consent}</p><p className="field-error" role="alert">{errors.form}</p>
    <button className="button wide" disabled={busy} type="submit">{busy?t('Saving your order…','جارٍ حفظ طلبك…'):t('Place order & continue to WhatsApp','أرسل الطلب وتابع عبر واتساب')}<Icon name="arrow" size={18}/></button>
   </form>
   <aside className="checkout-selection"><p className="eyebrow">{t('YOUR SELECTION','اختياراتك')}</p>{lines.map(({line,watch})=>watch&&<div className="checkout-item" key={line.productId+':'+line.variant}><div><h3>{watch.name}</h3><p>{watch.variants[line.variant].dial[arabic?1:0]}</p><p className="small">{watch.variants[line.variant].sku+' · '+line.quantity+' ×'}</p></div><strong>{priceLabel(watch.variants[line.variant],arabic)}</strong></div>)}<p className="small muted">{t('Payment is arranged on WhatsApp. We confirm your final total and delivery before payment.','يُرتّب الدفع عبر واتساب. نؤكّد المبلغ النهائي والتوصيل قبل الدفع.')}</p><Link className="text-link" href="/cart">{t('Edit your bag','عدّل حقيبتك')}</Link></aside>
  </div>}
 </div>
}
