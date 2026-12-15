/* Push-only worker: no fetch handler, offline page cache or customer data. */
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
function storage(){return new Promise((resolve,reject)=>{const request=indexedDB.open('dm-order-alerts',1);request.onupgradeneeded=()=>request.result.createObjectStore('seen');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error('Notification storage unavailable'));});}
async function once(id){
 const db=await storage();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('seen','readwrite'),store=tx.objectStore('seen'),request=store.get(id);let fresh=false;request.onsuccess=()=>{if(!request.result){fresh=true;store.put(Date.now(),id);}const old=store.openCursor();old.onsuccess=()=>{const c=old.result;if(c){if(c.value<Date.now()-7*86400000)c.delete();c.continue();}};};tx.oncomplete=()=>resolve(fresh);tx.onerror=()=>reject(Error('Notification storage unavailable'));});}finally{db.close();}
}
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let data;try{data=event.data.json();}catch{return;}
 if(!data||!/^[a-f0-9-]{36}$/i.test(data.id)||!['order-request','test'].includes(data.kind)||!['diamond-milano','evolix','order-staff'].includes(data.dashboard)||data.kind==='order-request'&&!/^[A-Z0-9-]{1,50}$/i.test(data.order))return;
 let fresh;try{fresh=await once(data.id);}catch{fresh=!(await self.registration.getNotifications({tag:'dm-order-'+data.id})).length;}
 if(!fresh)return;
 const path='/admin/'+data.dashboard+'?view=orders'+(data.kind==='order-request'?'&order='+encodeURIComponent(data.order):'');
 await self.registration.showNotification(data.kind==='test'?'Diamond Milano · test alert':'New order · needs review',{
  body:data.kind==='test'?'Order alerts are enabled on this device.':'A new order request was saved. Sign in to review it.',
  tag:'dm-order-'+data.id,renotify:false,icon:'/admin/brand.svg',badge:'/admin/favicon.svg',silent:false,actions:[{action:'view-orders',title:'View Orders'}],data:{path}
 });
})()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();const path=event.notification.data?.path;
 if(typeof path!=='string'||!/^\/admin\/(?:diamond-milano|evolix|order-staff)\?view=orders(?:&order=[A-Z0-9%-]+)?$/i.test(path))return;
 event.waitUntil((async()=>{const url=new URL(path,self.location.origin).href,windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const window=windows.find(w=>new URL(w.url).origin===self.location.origin&&new URL(w.url).pathname.startsWith('/admin/'));if(window){await window.navigate(url);await window.focus();}else await self.clients.openWindow(url);})());
});
