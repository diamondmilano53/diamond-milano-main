'use client';
import Link from 'next/link';
import Image from 'next/image';
import {useEffect,useState} from 'react';
import {useShop} from './shop';
import {Icon} from './icon';
import {readApiJson,accountErrorMessage,StoreConnectionError} from '@/lib/api-response';

type Customer={id:number;name:string;email:string|null;phone:string;profile_completed:boolean;checkout_account?:boolean;contact_email?:string};
type Address=Record<string,string>;
type Order={order_number:string;status:string;total_amount:string;currency:string;pricing_pending?:boolean;quoted_total?:string;whatsapp_status?:string};
async function request(url:string,body?:unknown,method?:string){
 const response=await fetch(url,{method:method||(body===undefined?'GET':'POST'),credentials:'same-origin',headers:body===undefined?{Accept:'application/json'}:{'Content-Type':'application/json',Accept:'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(95000)});
 const data=await readApiJson(response);if(!response.ok){if(response.status>=500)throw new StoreConnectionError();throw new Error(typeof data.error==='string'?data.error:data.error?.message||'Please try again.')}return data;
}

export function Account(){
 const {t,primaryWhatsApp,arabic}=useShop();
 const [customer,setCustomer]=useState<Customer|null>(null),[address,setAddress]=useState<Address>({}),[orders,setOrders]=useState<Order[]>([]);
 const [loading,setLoading]=useState(true),[register,setRegister]=useState(false),[editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[showPassword,setShowPassword]=useState(false);
 const [starting,setStarting]=useState(false);
 useEffect(()=>{if(!busy)return;const timer=setTimeout(()=>setStarting(true),12000);return()=>clearTimeout(timer)},[busy]);
 useEffect(()=>{
  let active=true;
  async function open(){
   try{
    const session=await request('/api/storefront/auth/session');if(!active)return;if(![null,'admin','customer'].includes(session.kind))throw new StoreConnectionError();
    if(session.kind==='admin'){window.location.replace(session.account.dashboard);return}
    if(session.kind==='customer'){
     const [profile,history]=await Promise.all([request('/api/account/me'),request('/api/account/orders')]);
     if(active){setCustomer(profile.customer);setAddress(profile.address||{});setOrders(history)}
    }
   }catch{if(active)setMessage(arabic?'تعذّر فتح الحساب. يرجى تحديث الصفحة.':'Your account is unavailable. Please refresh to try again.')}
   finally{if(active)setLoading(false)}
  }
  void open();return()=>{active=false};
 },[arabic]);
 async function signOut(){
  setStarting(false);setBusy(true);try{await request('/api/auth/logout',{});setCustomer(null);setOrders([]);setAddress({});setEditing(false);setMessage('')}
  catch(error){setMessage(accountErrorMessage(error,arabic))}finally{setBusy(false)}
 }
 const profileForm=customer&&<form className="profile-form" onSubmit={async event=>{
  event.preventDefault();const values=new FormData(event.currentTarget);setStarting(false);setBusy(true);setMessage('');
  try{
   const data=await request('/api/account/profile',{name:values.get('name'),phone:values.get('phone'),address:Object.fromEntries(['country','region','area','block','street','building','floor','apartment','postal_code'].map(key=>[key,values.get(key)||'']))},'PUT');
   setCustomer(data.customer);setAddress(data.address);setEditing(false);setMessage(t('Your details are saved.','حُفظت بياناتك.'));
  }catch(error){setMessage(accountErrorMessage(error,arabic))}finally{setBusy(false)}
 }}>
  <div className="profile-fields">
   <label className="full-field" htmlFor="profile-name">{t('Full name','الاسم الكامل')}<input id="profile-name" name="name" defaultValue={customer.name} required maxLength={150} autoComplete="name"/></label>
   <label className="full-field" htmlFor="profile-phone">{t('Mobile number','رقم الهاتف')}<input id="profile-phone" name="phone" type="tel" defaultValue={customer.phone} required maxLength={30} autoComplete="tel" placeholder="+965 …"/><small>{t('Include your country code.','مع رمز الدولة.')}</small></label>
   {([
    ['country','Country','الدولة','country-name',true],['region','City','المدينة','address-level2',true],['area','Area','المنطقة','address-level3',true],['block','Block / district','القطعة / الحي','',false],['street','Street','الشارع','address-line1',true],['building','Building / house','المبنى / المنزل','address-line2',true],['floor','Floor (optional)','الطابق (اختياري)','',false],['apartment','Apartment (optional)','الشقة (اختياري)','',false],['postal_code','Postal code (optional)','الرمز البريدي (اختياري)','postal-code',false]
   ] as const).map(([key,en,ar,autoComplete,required])=><label key={key} htmlFor={'profile-'+key}>{t(en,ar)}<input id={'profile-'+key} name={key} defaultValue={address[key]||(key==='country'?'Kuwait':'')} required={required} maxLength={key==='postal_code'?20:150} autoComplete={autoComplete||'off'}/></label>)}
  </div>
  <button className="button wide" disabled={busy}>{busy?t('Saving…','جارٍ الحفظ…'):t('Save details','احفظ البيانات')}<Icon name="arrow" size={17}/></button>
  {editing&&<button className="text-link" type="button" onClick={()=>{setEditing(false);setMessage('')}}>{t('Cancel','إلغاء')}</button>}
 </form>;
 if(loading)return <div className="container account-loading" role="status">{t('Opening your account…','نفتح حسابك…')}</div>;
 if(customer?.profile_completed&&!editing)return <div className="container account-page">
  <header className="page-heading"><p className="eyebrow">DIAMOND MILANO</p><h1>{t('Welcome, ','مرحباً، ')+customer.name.split(' ')[0]+'.'}</h1></header>
  <div className="account-layout"><section className="account-card"><h2>{t('Your details','بياناتك')}</h2><p>{customer.name}<br/>{customer.email}<br/>{customer.phone}</p><address className="account-address">{[address.building,address.street,address.block,address.area,address.region,address.country,address.postal_code].filter(Boolean).join(', ')}</address><button className="text-link" onClick={()=>{setEditing(true);setMessage('')}}>{t('Edit details','تعديل البيانات')} ↗</button><button className="text-link" disabled={busy} onClick={signOut}>{t('Sign out','تسجيل الخروج')} ↗</button>{customer.checkout_account&&<form className="account-save-signin" onSubmit={async event=>{event.preventDefault();setStarting(false);setBusy(true);setMessage('');try{const values=new FormData(event.currentTarget),data=await request('/api/account/sign-in',{email:values.get('email'),password:values.get('password')});setCustomer(data.customer);setMessage(t('You can now sign in on another device.','يمكنك الآن تسجيل الدخول من جهاز آخر.'))}catch(error){setMessage(accountErrorMessage(error,arabic))}finally{setBusy(false)}}}><h3>{t('Your details are saved on this device.','بياناتك محفوظة على هذا الجهاز.')}</h3><p>{t('Add an email and password to use your account on another device.','أضف بريداً إلكترونياً وكلمة مرور لاستخدام حسابك من جهاز آخر.')}</p><label>{t('Email','البريد الإلكتروني')}<input name="email" type="email" required autoComplete="username" defaultValue={customer.contact_email||''}/></label><label>{t('Password','كلمة المرور')}<input name="password" type="password" required autoComplete="new-password"/></label><button className="button" disabled={busy}>{t('Add sign-in details','أضف بيانات الدخول')}</button></form>}</section>
   <section className="account-card"><h2>{t('Order history','سجل الطلبات')}</h2>{orders.length?orders.map(order=><div className="account-order" key={order.order_number}><strong>{order.order_number}</strong><span>{(order.whatsapp_status||order.status).replaceAll('_',' ')}</span><small>{order.pricing_pending&&!order.quoted_total?t('Price to confirm','السعر للتأكيد'):order.currency+' '+(order.quoted_total||order.total_amount)}</small></div>):<p className="muted account-empty">{t('Your orders will appear here.','ستظهر طلباتك هنا.')}</p>}<Link href="/wishlist" className="text-link"><Icon name="heart" size={17}/>{t('Your wishlist','مفضّلتك')}</Link><Link href="/collection" className="text-link">{t('Explore watches','استكشف الساعات')}<Icon name="arrow" size={17}/></Link></section></div><p className="account-message" role="status">{message||(busy&&starting?t('Connecting to the store… Please keep this page open.','جارٍ الاتصال بالمتجر… يرجى إبقاء هذه الصفحة مفتوحة.'):'')}</p>
 </div>;
 return <div className="account-entry">
  <div className="account-visual"><Image fill sizes="(max-width: 600px) 100vw, 55vw" preload unoptimized src="/hero-studio-v2.webp" alt={t('Diamond Milano men’s blue-dial watch with a silver-tone bracelet','ساعة دايموند ميلانو الرجالية بمينا أزرق وسوار فضي')}/></div>
  <section className="account-entry-panel" aria-labelledby="account-title"><div className="account-entry-card">
   {!customer&&<div className="auth-tabs"><button aria-pressed={!register} onClick={()=>{setRegister(false);setShowPassword(false);setMessage('')}}>{t('Sign in','دخول')}</button><button aria-pressed={register} onClick={()=>{setRegister(true);setShowPassword(false);setMessage('')}}>{t('Create account','حساب جديد')}</button></div>}
   <p className="eyebrow">DIAMOND MILANO</p><h1 id="account-title">{customer?t('Your details.','بياناتك.'):register?t('Make it yours.','عالمك الخاص.'):t('Welcome back.','أهلاً بعودتك.')}</h1>
   {customer?<><p className="auth-subtitle">{t('A few details for your next delivery.','بيانات بسيطة لتوصيل طلبك القادم.')}</p>{profileForm}{!editing&&<button className="text-link" disabled={busy} onClick={signOut}>{t('Sign out','تسجيل الخروج')}</button>}</>:<form key={String(register)} onSubmit={async event=>{
    event.preventDefault();const values=new FormData(event.currentTarget);setStarting(false);setBusy(true);setMessage('');
    try{
     const data=await request(register?'/api/auth/register':'/api/storefront/auth/login',Object.fromEntries(values));
     if(data.kind==='admin'){window.location.assign(data.account.dashboard);return}
     setCustomer(data.customer);setAddress({});setOrders(await request('/api/account/orders'));
     if(data.customer.profile_completed){const profile=await request('/api/account/me');setAddress(profile.address||{})}
    }catch(error){setMessage(accountErrorMessage(error,arabic))}finally{setBusy(false)}
   }}>
    <label htmlFor="account-email">{register?t('Email','البريد الإلكتروني'):t('Email or username','البريد الإلكتروني أو اسم المستخدم')}<input id="account-email" name={register?'email':'username'} type={register?'email':'text'} required maxLength={254} autoComplete="username" autoCapitalize="none" spellCheck={false}/></label>
    <label htmlFor="account-password">{t('Password','كلمة المرور')}<span className="password-input"><input id="account-password" name="password" aria-label={t('Password','كلمة المرور')} type={showPassword?'text':'password'} required autoComplete={register?'new-password':'current-password'} aria-describedby={message?'account-feedback':undefined}/><button type="button" aria-pressed={showPassword} aria-label={showPassword?t('Hide password','إخفاء كلمة المرور'):t('Show password','إظهار كلمة المرور')} onClick={()=>setShowPassword(!showPassword)}>{showPassword?t('Hide','إخفاء'):t('Show','إظهار')}</button></span></label>
    <p id="account-feedback" className="account-message" role="status" aria-live="polite">{message||(busy&&starting?t('Connecting to the store… Please keep this page open.','جارٍ الاتصال بالمتجر… يرجى إبقاء هذه الصفحة مفتوحة.'):'')}</p>
    <button className="button wide" disabled={busy}>{busy?t('Please wait…','يرجى الانتظار…'):register?t('Create account','إنشاء حساب'):t('Sign in','دخول')}<Icon name="arrow" size={17}/></button>
    {register&&<p className="auth-privacy">{t('By continuing, you agree to our','بالمتابعة، توافق على')} <Link href="/privacy">{t('Privacy notice','إشعار الخصوصية')}</Link>.</p>}
   </form>}
   {customer&&<p id="account-feedback" className="account-message" role="status" aria-live="polite">{message||(busy&&starting?t('Connecting to the store… Please keep this page open.','جارٍ الاتصال بالمتجر… يرجى إبقاء هذه الصفحة مفتوحة.'):'')}</p>}
   <a className="auth-help" href={primaryWhatsApp} target="_blank" rel="noreferrer">{t('Need help? Contact us','تحتاج مساعدة؟ تواصل معنا')} ↗</a>
  </div></section>
 </div>;
}
