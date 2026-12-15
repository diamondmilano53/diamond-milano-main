/* Permission is requested only from the explicit Enable button. */
(()=>{
 'use strict';let enabled=false;
 const t=(en,ar)=>window.DMAdminUX?.text(en,ar)||en,key=()=> 'dm.admin.push-device.'+state.account.id;
 const make=(tag,text)=>{const element=document.createElement(tag);if(text)element.textContent=text;return element;};
 const bytes=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),char=>char.charCodeAt(0));
 function saved(){try{return localStorage.getItem(key())||'';}catch{return '';}}
 function remember(id){try{if(id)localStorage.setItem(key(),id);else localStorage.removeItem(key());}catch{}}
 async function panel(){
  const root=make('section'),title=make('h3',t('Order alerts on this device','تنبيهات الطلبات على هذا الجهاز')),status=make('p');status.setAttribute('role','status');root.append(title,status);
  let data;try{data=await api('/api/storefront/admin/control/order-alerts');}catch(error){status.textContent=error.message;return root;}
  const supported=isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
  if(!supported||!data.available){status.textContent=!supported?t('This browser needs HTTPS and Web Push support.','يتطلب هذا المتصفح HTTPS ودعم إشعارات الويب.'):t('Order alerts are not configured here yet.','لم تتم تهيئة تنبيهات الطلبات هنا بعد.');return root;}
  const current=data.devices.find(d=>d.id===saved()&&d.enabled&&d.valid);enabled=!!current;
  status.textContent=enabled?t('Enabled. Browser and device sound settings apply.','مفعّلة. تُطبَّق إعدادات الصوت في المتصفح والجهاز.'):t('Get a notification when a new order request is saved, even with this tab closed.','تلقَّ إشعاراً عند حفظ طلب جديد، حتى لو كانت علامة التبويب مغلقة.');
  const controls=make('div');controls.className='dmops-actions';root.append(controls);
  async function run(button,work){button.disabled=true;try{await work();}catch(error){status.textContent=error.message;}finally{button.disabled=button===enable?enabled:button===disable||button===test?!enabled:false;}}
  const enable=make('button',t('Enable order alerts','تفعيل تنبيهات الطلبات'));enable.type='button';enable.className='button';enable.disabled=enabled;controls.append(enable);
  enable.onclick=()=>run(enable,async()=>{
   const permission=await Notification.requestPermission();if(permission!=='granted')throw Error(t('Allow notifications in this browser to enable alerts.','اسمح بالإشعارات في هذا المتصفح لتفعيل التنبيهات.'));
   const registration=await navigator.serviceWorker.register('/admin/order-alert-sw.js',{scope:'/admin/',updateViaCache:'none'});await navigator.serviceWorker.ready;
   let subscription=await registration.pushManager.getSubscription();if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(data.publicKey)});
   const device=await api('/api/storefront/admin/control/order-alerts/devices',{subscription:subscription.toJSON(),label:'Browser device'});remember(device.id);enabled=true;status.textContent=t('Enabled. Send a test alert to check your device sound settings.','مفعّلة. أرسل إشعاراً تجريبياً للتحقق من إعدادات الصوت.');disable.disabled=false;test.disabled=false;
  });
  const disable=make('button',t('Disable this device','تعطيل هذا الجهاز'));disable.type='button';disable.className='button secondary';disable.disabled=!enabled;controls.append(disable);
  disable.onclick=()=>run(disable,async()=>{const id=saved();if(id)await api('/api/storefront/admin/control/order-alerts/devices/'+encodeURIComponent(id),undefined,{method:'DELETE'});const registration=await navigator.serviceWorker.getRegistration('/admin/');await(await registration?.pushManager.getSubscription())?.unsubscribe();remember('');enabled=false;test.disabled=true;enable.disabled=false;status.textContent=t('Order alerts disabled on this device.','عُطّلت تنبيهات الطلبات على هذا الجهاز.');});
  const test=make('button',t('Send test alert','إرسال إشعار تجريبي'));test.type='button';test.className='button secondary';test.disabled=!enabled;controls.append(test);
  test.onclick=()=>run(test,async()=>{await api('/api/storefront/admin/control/order-alerts/test',{deviceId:saved()});status.textContent=t('Test alert queued. Check your device notifications and sound.','أُضيف الإشعار التجريبي للإرسال. تحقق من إشعارات الجهاز والصوت.');});
  for(const device of data.devices.filter(d=>d.id!==saved()&&d.enabled)){
   const row=make('p',device.label+' · '+new Date(device.created_at).toLocaleDateString()),revoke=make('button',t('Revoke device','إلغاء تسجيل الجهاز'));revoke.type='button';revoke.className='text-link';revoke.onclick=()=>run(revoke,async()=>{await api('/api/storefront/admin/control/order-alerts/devices/'+device.id,undefined,{method:'DELETE'});row.remove();});row.append(' ',revoke);root.append(row);
  }
  return root;
 }
 window.DMOrderPush={panel,isEnabled:()=>enabled};
})();
