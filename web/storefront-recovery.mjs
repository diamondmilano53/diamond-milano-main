// Only public page rendering can use this screen. API writes and staff routes
// keep their original responses; no prices, inventory or customer data are cached.
export function isStorefrontDocument(request) {
 const {pathname}=new URL(request.url);
 return request.method==='GET'&&!/^\/(?:api|admin|media|__media|__translate|_next)(?:\/|$)/.test(pathname)&&
  !/\.[^/]+$/.test(pathname)&&!request.headers.has('rsc')&&
  !request.headers.get('accept')?.includes('text/x-component');
}

export const reconnectCopy={
 en:{title:'Opening the collection',waiting:'Connecting to Diamond Milano. Your page will open automatically.',slow:'This is taking a little longer. We’re still connecting to the store.',stopped:'We couldn’t connect to the store. Please try again or contact our team.',retry:'Try again',contact:'Contact our team'},
 ar:{title:'جارٍ فتح المجموعة',waiting:'جارٍ الاتصال بدايموند ميلانو. ستفتح صفحتك تلقائياً.',slow:'يستغرق الاتصال وقتاً أطول قليلاً. ما زلنا نحاول الاتصال بالمتجر.',stopped:'تعذّر الاتصال بالمتجر. يرجى المحاولة مجدداً أو التواصل مع فريقنا.',retry:'حاول مجدداً',contact:'تواصل مع فريقنا'}
};

// Shared by the edge response and React's global error boundary. The function
// is self-contained so the edge can serve it without any framework downloads.
export function startStoreReconnect(copy=reconnectCopy) {
 const key='dm.store-reconnect.v1',started=Date.now(),deadline=started+90000;
 let stopped=false,controller=null,timer=null,reloads=0;
 const path=location.pathname,localized=path==='/'||path==='/ar'||/^\/(?:ar\/)?(?:watches\/|magazine\/guides\/)/.test(path);
 let arabic=/^\/ar(?:\/|$)/.test(path);
 try{if(!localized)arabic=JSON.parse(localStorage.getItem('dm.shop.v2')||'{}').locale==='ar'}catch{}
 const text=copy[arabic?'ar':'en'];
 document.documentElement.lang=arabic?'ar':'en';document.documentElement.dir=arabic?'rtl':'ltr';
 for(const field of ['title','retry','contact'])document.querySelectorAll('[data-reconnect="'+field+'"]').forEach(node=>node.textContent=text[field]);
 const status=document.getElementById('dm-reconnect-status'),retry=document.getElementById('dm-reconnect-retry');
 const say=value=>{if(status)status.textContent=value};
 const stop=()=>{stopped=true;controller?.abort();clearTimeout(timer);document.documentElement.classList.remove('dm-reconnecting')};
 try{const previous=JSON.parse(sessionStorage.getItem(key)||'null');if(previous&&started-previous.started<300000)reloads=previous.reloads||0}catch{}
 const manual=()=>{try{sessionStorage.removeItem(key)}catch{}stop();location.reload()};
 retry?.addEventListener('click',manual);window.addEventListener('pagehide',stop,{once:true});
 async function connect(){
  if(stopped)return;
  if(Date.now()>=deadline||reloads>=2){say(text.stopped);stop();return}
  say(Date.now()-started>=20000?text.slow:text.waiting);
  controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),Math.min(20000,deadline-Date.now()));
  try{
   const response=await fetch('/api/storefront/catalogue',{cache:'no-store',credentials:'omit',signal:controller.signal});
   if(response.ok){const data=await response.json();if(Array.isArray(data?.products)&&data.images&&data.details&&!stopped){
    try{sessionStorage.setItem(key,JSON.stringify({started,reloads:reloads+1}))}catch{}
    stop();location.reload();return;
   }}
  }catch{/* A waking or offline backend is expected here; never submit an order. */}
  finally{clearTimeout(timeout)}
  if(!stopped)timer=setTimeout(connect,Math.min(3000,Math.max(0,deadline-Date.now())));
 }
 say(text.waiting);document.documentElement.classList.add('dm-reconnecting');connect();
 return()=>{stop();retry?.removeEventListener('click',manual);window.removeEventListener('pagehide',stop)};
}

export const reconnectStyles=`
 *{box-sizing:border-box}body{margin:0;background:#fbfaf6;color:#203c2c;font:16px/1.65 Arial,sans-serif}
 .dm-connect{width:min(100% - 40px,520px);margin:18vh auto;text-align:center}
 .dm-connect-logo{display:block;width:160px;height:65px;object-fit:contain;margin:0 auto 36px}
 .dm-connect h1{font:400 clamp(30px,6vw,42px)/1.2 Georgia,serif;margin:26px 0 14px}
 .dm-connect p{min-height:54px;margin:0 auto 26px;max-width:420px;color:#4b5d52}
 .dm-connect-progress{height:2px;background:#dfdacd;width:120px;margin:auto;overflow:hidden}
 .dm-connect-progress span{display:block;width:40%;height:100%;background:#9b7645}
 .dm-reconnecting .dm-connect-progress span{animation:dm-connect-move 1.8s ease-in-out infinite alternate}
 .dm-connect-actions{display:flex;justify-content:center;align-items:center;gap:18px;flex-wrap:wrap}
 .dm-connect button{font:inherit;border:1px solid #203c2c;background:#203c2c;color:#fffdf6;padding:11px 23px;cursor:pointer;border-radius:4px}
 .dm-connect a{color:#203c2c;text-underline-offset:4px;font-size:14px}
 .dm-connect :is(a,button):focus-visible{outline:3px solid #9b7645;outline-offset:5px}
 @keyframes dm-connect-move{to{transform:translateX(150%)}}
 @media(prefers-reduced-motion:reduce){.dm-reconnecting .dm-connect-progress span{animation:none;width:100%}}
 @media(max-width:480px){.dm-connect{margin-top:15vh}.dm-connect-actions{flex-direction:column;gap:20px}}
`;

export function storefrontRecoveryResponse(request) {
 const ar=/^\/ar(?:\/|$)/.test(new URL(request.url).pathname),copy=reconnectCopy[ar?'ar':'en'];
 const nonce=crypto.randomUUID();
 const html=`<!doctype html><html lang="${ar?'ar':'en'}" dir="${ar?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diamond Milano</title><link rel="icon" href="/favicon-96.png" type="image/png"><style nonce="${nonce}">${reconnectStyles}</style></head><body><main class="dm-connect"><img class="dm-connect-logo" src="/brand.svg" width="160" height="65" alt="Diamond Milano"><div class="dm-connect-progress" aria-hidden="true"><span></span></div><h1 data-reconnect="title">${copy.title}</h1><p id="dm-reconnect-status" role="status" aria-live="polite">${copy.waiting}</p><div class="dm-connect-actions"><button id="dm-reconnect-retry" data-reconnect="retry" type="button">${copy.retry}</button><a data-reconnect="contact" href="https://wa.me/96567795741">${copy.contact}</a></div><noscript><p><a href="">${copy.retry}</a></p></noscript></main><script nonce="${nonce}">(${startStoreReconnect.toString()})(${JSON.stringify(reconnectCopy)});</script></body></html>`;
 return new Response(html,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Retry-After':'5','X-Content-Type-Options':'nosniff','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`}});
}
