import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {startNextTestServer} from './next-server.mjs';

// This harness always starts its own PGlite-memory API on loopback.
process.env.GA4_MANUAL_COLLECTION_READY='false';
process.env.GA4_MEASUREMENT_ID='';
const server=await startNextTestServer(),out='output/playwright/catalogue-traffic';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'}),errors=[],report={synthetic:true,productionDatabaseUsed:false,cases:[]};
let context,page;
try{
 context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
 await context.addInitScript(()=>{localStorage.setItem('dm.analytics-consent.v1','denied');sessionStorage.setItem('dm.brand-reveal.v1','seen')});
 await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 page=await context.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));
 let refreshes=0,fullOrders=0,alertPolls=0;
 page.on('request',request=>{const path=new URL(request.url()).pathname;if(request.method()==='GET'){
  if(path==='/api/storefront/catalogue')refreshes++;
  if(path==='/api/storefront/admin/orders')fullOrders++;
  if(path==='/api/storefront/admin/orders/notifications')alertPolls++;
 }});
 const catalogue=await(await fetch(server.api+'/api/storefront/catalogue')).json();
 const watch=catalogue.products.find(p=>p.variants.some(v=>v.sku==='DM-001-02'));
 const index=watch.variants.findIndex(v=>v.sku==='DM-001-02'),variant=watch.variants[index];
 for(const width of [1440,390])for(const ar of [false,true]){
  await page.setViewportSize({width,height:960});
  await page.goto(server.base+(ar?'/ar':'')+'/watches/'+watch.slug+'?sku='+variant.sku,{waitUntil:'networkidle'});
  await page.locator('.product-page[data-selected-sku="'+variant.sku+'"]').waitFor();
  assert.equal(await page.locator('html').getAttribute('dir'),ar?'rtl':'ltr');
  assert.ok((await page.locator('.product-price').innerText()).includes(Number(variant.price).toFixed(3)));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:out+'/'+(ar?'ar':'en')+'-'+width+'.png'});
  report.cases.push({width,language:ar?'ar':'en',sku:variant.sku,price:variant.price});
 }
 const before=refreshes;
 await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));});
 await page.waitForTimeout(150);assert.equal(refreshes,before,'Fresh server data should not be downloaded again on focus');
 await page.evaluate(()=>{const actual=Date.now;Date.now=()=>actual()+61000;});
 const refreshed=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/storefront/catalogue');
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await refreshed;
 await page.waitForTimeout(200);const once=refreshes;
 await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));});
 await page.waitForTimeout(150);assert.equal(refreshes,once);
 report.focusRefreshesThrottled=true;

 await page.setViewportSize({width:1440,height:960});
 await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem('dm.shop.v2')||'{}');localStorage.setItem('dm.shop.v2',JSON.stringify({...saved,locale:'en'}));});
 await page.goto(server.base+'/admin',{waitUntil:'networkidle'});
 await page.locator('#account-email').fill('test-owner');await page.locator('#account-password').fill('Owner-test-password-2026!');
 await page.locator('.account-entry-card form').getByRole('button',{name:'Sign in',exact:true}).click();
 await page.locator('#workspace:not([hidden])').waitFor();
 await page.waitForFunction(()=>Boolean(window.DMAdminOrders));
 await page.evaluate(()=>window.DMAdminOrders.poll());assert.equal(fullOrders,0,'Background alerts must not fetch complete orders');
 const created=await context.request.post(server.base+'/api/storefront/orders',{headers:{Origin:server.base},data:{details:{consent:true,fullName:'Synthetic bandwidth check',phone:'+96500000000',country:'Kuwait',city:'Synthetic city',area:'Test area',block:'1',street:'Test street',building:'1'},requestKey:randomUUID(),items:[{productId:watch.id,variant:index,quantity:1}]}});
 assert.equal(created.status(),201,await created.text());const order=await created.json();
 await page.evaluate(()=>window.DMAdminOrders.poll());
 const alert=page.locator('.dmops-order-alert');await alert.waitFor();assert.ok((await alert.innerText()).includes(order.id));
 assert.equal(fullOrders,0);assert.ok(alertPolls>=2);
 await alert.getByRole('button',{name:'Dismiss',exact:true}).click();await page.evaluate(()=>window.DMAdminOrders.poll());
 assert.equal(await page.locator('.dmops-order-alert').count(),0,'Repeated deltas must not repeat an alert');
 await page.locator('#notifications').click();
 await page.getByRole('button',{name:new RegExp(order.id)}).last().click();
 await page.waitForFunction(id=>new URL(location.href).searchParams.get('order')===id,order.id);
 const drawer=page.locator('.dmux-drawer:not(.dmux-confirm)').last();await drawer.getByText(variant.sku,{exact:false}).first().waitFor();
 assert.ok(fullOrders>0);assert.ok(await drawer.locator('img').count()>0);
 await page.screenshot({path:out+'/admin-order.png'});
 report.alertsUseDeltas=true;report.exactOrderOpens=true;report.repeatedAlertSuppressed=true;
 assert.deepEqual(errors,[]);report.passed=true;
}catch(error){report.failure=error.stack;process.exitCode=1;await page?.screenshot({path:out+'/failure.png'}).catch(()=>{});}
finally{report.errors=errors;writeFileSync(out+'/validation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();await server.stop();}
