import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';

const live=process.argv.includes('--live');
const base=live?'https://diamondmilano.com':'http://127.0.0.1:54958';
// Only pass --isolated when the local proxy points to api/tests/preview-server.cjs.
const isolated=!live&&process.argv.includes('--isolated');
const output='output/playwright/'+(live?'live':'local')+'-kuwait';
mkdirSync(output,{recursive:true});
const data=await (await fetch(base+'/api/storefront/catalogue')).json();
const sku='DM-015-07';
const product=data.products.find(p=>p.variants.some(v=>v.sku===sku));
const variant=product.variants.findIndex(v=>v.sku===sku);
const cart=[{productId:product.id,variant,quantity:1}];
const browser=await chromium.launch({channel:'chrome'});
async function test(mobile,locale){
 const name=(mobile?'phone':'desktop')+'-'+locale;
 const ar=locale==='ar';
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 const drafts=[],requests=[],statuses=[];
 page.setDefaultTimeout(14000);
 page.on('pageerror',err=>console.error(name,err.message.slice(0,140)));
 await page.addInitScript(({cart,locale})=>{
  sessionStorage.setItem('dm.brand-reveal.v1','seen');
  localStorage.setItem('dm.shop.v2',JSON.stringify({cart,locale,wishlist:[],compare:[]}));
 },{cart,locale});
 await page.route('https://wa.me/**',route=>{
  drafts.push(new URL(route.request().url()));
  return route.fulfill({status:204});
 });
 await page.route('**/api/storefront/orders*',route=>{
  const body=route.request().postDataJSON();
  requests.push(body);
  if(isolated)return route.continue();
  return route.fulfill({json:{id:'TEST-LOCAL',items:[{sku,price:'12.000',name:'Petite Roman',finish:['Silver','فضي'],quantity:1}]}});
 });
 page.on('response',r=>{if(r.url()===base+'/api/storefront/orders')statuses.push(r.status())});
 try{
  await page.goto(base+'/checkout',{waitUntil:'domcontentloaded',timeout:60000});
  const input=key=>page.locator('#checkout-'+key);
  const country=input('phone-country'),phone=input('phone'),area=input('area'),city=input('city');
  await phone.waitFor();
  assert.equal(await country.inputValue(),'KW');
  assert.match(await country.locator('option').first().textContent(),/\+965/);
  assert.ok((await page.locator('.checkout-selection').innerText()).includes(sku));
  assert.equal(await page.evaluate(()=>document.documentElement.dir),ar?'rtl':'ltr');
  await input('fullName').fill('Preview Buyer');
  await phone.fill('+965 5555 1234');
  await phone.blur();
  assert.equal(await phone.inputValue(),'55551234');
  if(!mobile&&!ar){
   await country.selectOption('IN');
   await phone.fill('9876543210');
  }else if(ar){await phone.fill('٥٥٥٥١٢٣٤')}
  else await phone.fill('0096555551234');
  await city.fill(ar?'حَوْل':'hawal');
  await city.press('ArrowDown');
  await city.press('Enter');
  assert.equal(await city.inputValue(),ar?'حولي':'Hawalli');
  await area.fill('Unlisted place');
  await area.blur();
  assert.equal(await area.inputValue(),'Unlisted place');
  await area.fill(ar?'سالم':'salmiy');
  const options=page.locator('#checkout-area-options [role=option]');
  await options.first().waitFor();
  await page.evaluate(()=>window.scrollTo({top:document.getElementById('checkout-phone').getBoundingClientRect().top+scrollY-180,behavior:'instant'}));
  await page.waitForTimeout(350);
  await page.screenshot({path:output+'/checkout-'+name+'.jpg',quality:84});
  for(const field of [phone,country,city,area]){
   assert.ok(await field.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;
   }),'checkout control must be unobstructed');
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const salmiya=options.filter({hasText:ar?'السالمية':'Salmiya'}).first();
  if(mobile)await salmiya.tap();else await salmiya.click();
  assert.equal(await area.inputValue(),ar?'السالمية':'Salmiya');
  for(const [key,value] of Object.entries({block:'2',street:'Example Street',building:'4'}))await input(key).fill(value);
  await page.locator('[name=consent]').check();
  const handoff=page.waitForRequest('https://wa.me/**');
  await Promise.all([handoff,page.locator('.checkout-form button[type=submit]').click()]);
  await page.locator('#checkout-whatsapp').waitFor();
  assert.equal(requests.length,1);
  assert.ok([200,201].includes(statuses[0]));
  const phoneExpected=!mobile&&!ar?'+919876543210':'+96555551234';
  assert.equal(requests[0].details.phone,phoneExpected);
  assert.equal(drafts.length,1);
  assert.equal(drafts[0].pathname,'/96567795741');
  const text=drafts[0].searchParams.get('text');
  for(const value of [sku,'12.000',phoneExpected,ar?'السالمية':'Salmiya'])assert.ok(text.includes(value),value);
  if(isolated){
   assert.match(text,/TEST-/);
   assert.match(text,/https?:\/\/.*\/watches\//);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.getElementById('checkout-phone')?.value);
   assert.equal(await country.inputValue(),!mobile&&!ar?'IN':'KW');
   assert.equal(await phone.inputValue(),!mobile&&!ar?'9876543210':'55551234');
   assert.equal(await area.inputValue(),ar?'السالمية':'Salmiya');
  }
  console.log(name,sku,'one click, one request, handoff intercepted',isolated?'isolated API + saved address':'mock order');
 }catch(error){
  console.error(name,'requests',requests.length,statuses,'drafts',drafts.length,await page.locator('.field-error').allTextContents());
  await page.screenshot({path:output+'/error-'+name+'.jpg'});
  throw error;
 }finally{await page.close()}
}
try{
 for(const mobile of [true,false])for(const lang of ['en','ar'])await test(mobile,lang);
}finally{await browser.close()}
