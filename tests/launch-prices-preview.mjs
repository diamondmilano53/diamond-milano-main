import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const read=async path=>JSON.parse(await readFile(path,'utf8')),preview=await read('var/catalogue-review/private-preview.json');
assert.ok(preview.testMode&&preview.api==='http://127.0.0.1:54957'&&new URL(preview.store).hostname==='127.0.0.1');
const plan=await read('output/launch-prices/reconciliation.json'),catalog=await(await fetch(preview.api+'/api/storefront/catalogue')).json();
const find=sku=>{for(const watch of catalog.products){const index=watch.variants.findIndex(v=>v.sku===sku);if(index>=0)return {watch,index,variant:watch.variants[index]}}throw Error(sku)};
const href=sku=>{const {watch}=find(sku);return '/watches/'+(watch.id==='timeme'?'time-me-sport-watch':watch.slug)+'?sku='+sku};
const sample=['10.000','11.000','12.000','13.000'].map(price=>plan.rows.find(row=>row.status==='ACTIVE'&&row.price===price).sku);
const output='output/launch-prices';await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[],media=new Map();
try{
 for(const width of [390,1440])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(locale=>{if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[],outbound=[],mocked=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/media/**',async route=>{const url=route.request().url();if(media.has(url))return route.fulfill(media.get(url));const r=await route.fetch(),saved={status:r.status(),headers:r.headers(),body:await r.body()};if(r.ok())media.set(url,saved);return route.fulfill(saved)});
  await context.route('https://wa.me/**',route=>{outbound.push(route.request().url());return route.abort()});
  await context.route('**/api/storefront/orders',async route=>{
   if(route.request().method()!=='POST')return route.continue();
   const data=route.request().postDataJSON(),selected=data.items.map(line=>{const watch=catalog.products.find(p=>p.id===line.productId),variant=watch.variants[line.variant];return {watch,variant,quantity:line.quantity}});
   const quoteResponse=await fetch(preview.api+'/api/cart/quote',{method:'POST',headers:{Origin:preview.store,'Content-Type':'application/json'},body:JSON.stringify({items:selected.map(({watch,variant,quantity})=>({productId:watch.nativeId,variantId:variant.nativeId,qty:quantity,price:'0.001'}))})});
   assert.equal(quoteResponse.status,200);const quote=await quoteResponse.json();
   const items=selected.map(({watch,variant,quantity})=>{const line=quote.items.find(line=>line.variantId===variant.nativeId);assert.equal(line.price,variant.price);return {sku:variant.sku,name:watch.name,finish:variant.dial,quantity,price:line.price}});
   mocked.push({skus:items.map(i=>i.sku),subtotal:quote.subtotal});
   return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'PREVIEW-UNSENT-NOT-SAVED',items,total:quote.subtotal})});
  });
  const visit=async path=>{await page.goto(preview.store+path,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path)};
  const shot=async name=>page.screenshot({path:output+'/'+name+'-'+width+'-'+locale+'.png'});
  await visit('/');const shortcuts=page.locator('#categories');await shortcuts.scrollIntoViewIfNeeded();
  for(const [gender,price] of [['men',locale==='ar'?/١٠|10/:/10 KD/],['women',locale==='ar'?/١٢|12/:/12 KD/]]){
   const link=shortcuts.locator('[data-shortcut="'+gender+'"]');
   assert.equal(await link.getAttribute('href'),'/collection?gender='+gender);
   assert.match(await link.locator('.shortcut-price').innerText(),price);
  }
  await shortcuts.screenshot({path:output+'/category-prices-'+width+'-'+locale+'.png',style:'.site-header,.mobile-store-dock,.gulf-whatsapp{visibility:hidden!important}'});
  for(const sku of sample){
   const {variant}=find(sku),price='KWD '+variant.price;
   await visit('/collection?q='+sku);await page.locator('.collection-page[data-ready=true]').waitFor();const card=page.locator('.collection-grid .product-card');assert.equal(await card.count(),1);assert.equal(await card.getAttribute('data-sku'),sku);assert.equal(await card.locator('.card-pricing strong').innerText(),price);
   await card.locator('.product-card-copy').click();await page.locator('.product-page[data-selected-sku="'+sku+'"]').waitFor();assert.equal(await page.locator('.product-price bdi').innerText(),price);
   assert.ok(await page.locator('.finish-options button[aria-pressed=true]').getAttribute('aria-label').then(label=>label.includes(sku)));await page.locator('.product-main-photo img').evaluate(img=>img.decode());await shot(sku+'-product');
   await page.locator('.primary-purchase').click();await visit('/cart');assert.equal(await page.locator('.bag-line').count(),1);
   assert.match(await page.locator('.bag-line').innerText(),new RegExp(variant.dial[locale==='ar'?1:0].replace(/[.*+?^$()|[\]\\]/g,'\\$&')));
   assert.equal(await page.locator('.bag-summary dd bdi').first().innerText(),price);
   await page.locator('.cart-quantity input').fill('2');await page.locator('h1').click();const total='KWD '+(Number(variant.price)*2).toFixed(3);assert.equal(await page.locator('.bag-summary dd bdi').first().innerText(),total);await shot(sku+'-bag');
   await page.locator('.bag-summary a[href="/checkout"]').click();await page.locator('.checkout-form').waitFor();assert.equal(await page.locator('.checkout-item strong bdi').innerText(),price);assert.equal(await page.locator('.checkout-totals dd bdi').first().innerText(),total);
   for(const [key,value] of Object.entries({fullName:'Preview Shopper',phone:'+96555550000',country:'Kuwait',city:'Preview City',area:'Preview Area',block:'1',street:'Preview Street',building:'1'}))await page.locator('#checkout-'+key).fill(value);
   await page.locator('input[name=consent]').check();await page.locator('.checkout-form button[type=submit]').click();await page.locator('.order-message').waitFor();
   const draft=await page.locator('.order-message').inputValue();assert.ok(draft.includes(sku)&&draft.includes(price)&&draft.includes('2 ×'));const handoff=new URL(await page.locator('#checkout-whatsapp').getAttribute('href'));assert.equal(handoff.hostname,'wa.me');assert.equal(handoff.searchParams.get('text'),draft);await shot(sku+'-unsent-draft');
   report.push({width,locale,sku,unitPrice:variant.price,quantity:2,subtotal:total,canonicalQuoteVerified:true,unsentDraftVerified:true});
   await visit('/cart');await page.locator('.remove-line').click();
  }
  for(const pair of [['DM-002-01','DM-002-04'],['DM-009-02','DM-009-05']]){
   for(const sku of pair){await visit(href(sku));assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sku);assert.equal(await page.locator('.product-price bdi').innerText(),'KWD '+find(sku).variant.price)}
   assert.notEqual(find(pair[0]).variant.price,find(pair[1]).variant.price);
  }
  assert.equal(mocked.length,4);assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);console.log('PASS prices',width,locale,sample.join(', '));await context.close();
 }
 await writeFile(output+'/browser-validation.json',JSON.stringify({samples:report,orderEndpoint:'intercepted; canonical quote is read-only',realOrdersSubmitted:0,whatsAppMessagesSent:0},null,2));
}finally{await browser.close()}
