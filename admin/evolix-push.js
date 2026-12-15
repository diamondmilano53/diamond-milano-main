/* Permission is requested only from the explicit Enable button. */
(()=>{
 'use strict';let enabled=false,prompt=null,promptData=null,checking=false,checkedAccount='',promptBusy=false,dismissed=false;
 const t=(en,ar)=>window.DMAdminUX?.text(en,ar)||en,key=()=> 'dm.admin.push-device.'+state.account.id;
 const make=(tag,text)=>{const element=document.createElement(tag);if(text)element.textContent=text;return element;};
 const bytes=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),char=>char.charCodeAt(0));
 function saved(){try{return localStorage.getItem(key())||'';}catch{return '';}}
 function remember(id){try{if(id)localStorage.setItem(key(),id);else localStorage.removeItem(key());}catch{}}
 const supported=()=>isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
 const currentDevice=data=>data.devices.find(d=>d.id===saved()&&d.enabled&&d.valid);
 const dismissKey='dm.admin.order-alert-prompt.v1';
 function wasDismissed(){try{return dismissed||localStorage.getItem(dismissKey)==='dismissed';}catch{return dismissed;}}
 function dismiss(){dismissed=true;try{localStorage.setItem(dismissKey,'dismissed');}catch{}prompt?.remove();prompt=null;promptData=null;}
 async function enableDevice(data){
  // This first call must remain synchronous with either explicit Enable click.
  const permission=await Notification.requestPermission();if(permission!=='granted')throw Error(t('Allow notifications in this browser to enable alerts.','اسمح بالإشعارات في هذا المتصفح لتفعيل التنبيهات.'));
  const registration=await navigator.serviceWorker.register('/admin/order-alert-sw.js',{scope:'/admin/',updateViaCache:'none'});await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(data.publicKey)});
  const device=await api('/api/storefront/admin/control/order-alerts/devices',{subscription:subscription.toJSON(),label:'Browser device'});remember(device.id);enabled=true;
 }
 function drawPrompt(){
  if(!prompt||!promptData||promptBusy)return;prompt.replaceChildren();
  const copy=make('div'),title=make('h3',t('New orders, straight to this device','طلبات جديدة تصل مباشرةً إلى هذا الجهاز'));title.id='dm-order-alert-prompt-title';copy.append(title,make('p',t('Enable order alerts for saved requests, even when this tab is closed. Your browser and device control the sound.','فعّل تنبيهات الطلبات المحفوظة حتى عند إغلاق علامة التبويب. يتحكم المتصفح والجهاز في الصوت.')));
  const controls=make('div');controls.className='dmops-actions';const enable=make('button',t('Enable order alerts','تفعيل تنبيهات الطلبات')),later=make('button',t('Not now','ليس الآن')),status=make('p');enable.type=later.type='button';enable.className='button';later.className='button secondary';status.className='helper';status.setAttribute('role','status');
  enable.onclick=async()=>{if(promptBusy)return;promptBusy=true;enable.disabled=later.disabled=true;try{await enableDevice(promptData);dismiss();notice(t('Order alerts enabled. Use the bell to send a test alert.','تم تفعيل تنبيهات الطلبات. استخدم الجرس لإرسال إشعار تجريبي.'));}catch(error){if(Notification.permission==='denied'){dismiss();notice(t('Notifications are blocked. Change browser notification settings, then use the bell to enable alerts.','الإشعارات محظورة. غيّر إعدادات الإشعارات في المتصفح ثم استخدم الجرس لتفعيل التنبيهات.'),true);}else status.textContent=error.message;}finally{promptBusy=false;enable.disabled=later.disabled=false;}};
  later.onclick=dismiss;controls.append(enable,later);prompt.append(copy,controls,status);
 }
 async function maybePrompt(){
  const account=state.account;if(!state.authenticated||!account?.tabs.includes('orders')||!['SUPER_ADMIN','ADMIN','ORDER_MANAGER'].includes(account.role)){prompt?.remove();prompt=null;promptData=null;return;}
  if(prompt){drawPrompt();return;}if(checking||checkedAccount===String(account.id)||wasDismissed()||!supported()||Notification.permission==='denied')return;
  checking=true;checkedAccount=String(account.id);
  try{
   const data=await api('/api/storefront/admin/control/order-alerts');if(!data.available)return;
   enabled=!!currentDevice(data);if(enabled)return;
   const registration=await navigator.serviceWorker.getRegistration('/admin/'),subscription=await registration?.pushManager.getSubscription();
   if(subscription&&data.devices.some(d=>d.enabled&&d.valid)){enabled=true;return;}
   if(!state.authenticated||state.account?.id!==account.id||wasDismissed()||Notification.permission==='denied')return;
   promptData=data;prompt=make('section');prompt.className='panel dm-order-alert-prompt';prompt.setAttribute('role','region');prompt.setAttribute('aria-labelledby','dm-order-alert-prompt-title');el('main').prepend(prompt);drawPrompt();
  }catch{/* Optional reminder must never block the admin workspace. The bell remains available. */}finally{checking=false;}
 }
 async function panel(){
  const root=make('section'),title=make('h3',t('Order alerts on this device','تنبيهات الطلبات على هذا الجهاز')),status=make('p');status.setAttribute('role','status');root.append(title,status);
  let data;try{data=await api('/api/storefront/admin/control/order-alerts');}catch(error){status.textContent=error.message;return root;}
  if(!supported()||!data.available){status.textContent=!supported()?t('This browser needs HTTPS and Web Push support.','يتطلب هذا المتصفح HTTPS ودعم إشعارات الويب.'):t('Order alerts are not configured here yet.','لم تتم تهيئة تنبيهات الطلبات هنا بعد.');return root;}
  const current=currentDevice(data);enabled=!!current;
  status.textContent=enabled?t('Enabled. Browser and device sound settings apply.','مفعّلة. تُطبَّق إعدادات الصوت في المتصفح والجهاز.'):t('Get a notification when a new order request is saved, even with this tab closed.','تلقَّ إشعاراً عند حفظ طلب جديد، حتى لو كانت علامة التبويب مغلقة.');
  const controls=make('div');controls.className='dmops-actions';root.append(controls);
  if(Notification.permission==='denied')status.textContent=t('Notifications are blocked. Enable them in browser settings before using this control.','الإشعارات محظورة. فعّلها في إعدادات المتصفح قبل استخدام هذا التحكم.');
  async function run(button,work){button.disabled=true;try{await work();}catch(error){status.textContent=error.message;}finally{button.disabled=button===enable?enabled||Notification.permission==='denied':button===disable||button===test?!enabled:false;}}
  const enable=make('button',t('Enable order alerts','تفعيل تنبيهات الطلبات'));enable.type='button';enable.className='button';enable.disabled=enabled||Notification.permission==='denied';controls.append(enable);
  enable.onclick=()=>run(enable,async()=>{
   await enableDevice(data);dismiss();status.textContent=t('Enabled. Send a test alert to check your device sound settings.','مفعّلة. أرسل إشعاراً تجريبياً للتحقق من إعدادات الصوت.');disable.disabled=false;test.disabled=false;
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
 document.addEventListener('dm:admin-render',()=>void maybePrompt());
 document.addEventListener('dm:admin-locale',drawPrompt);
})();
