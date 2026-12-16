import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

const base=process.env.SEO_TEST_ORIGIN||'http://127.0.0.1:54968';
const out=process.env.SEO_TEST_OUTPUT||'output/playwright/audit-warning-followup';
mkdirSync(out,{recursive:true});
const catalog=await(await fetch(base+'/api/storefront/catalogue')).json();
const watch=catalog.products.find(p=>p.variants.some(v=>v.sku==='DM-001-02'));
const index=watch.variants.findIndex(v=>v.sku==='DM-001-02');
const browser=await chromium.launch({channel:'chrome'});
const report={origin:base,cases:[],errors:[],ordersCreated:0};let page;
const blockWrites=route=>!['GET','HEAD'].includes(route.request().method())||/google-analytics\.com|googletagmanager\.com|wa\.me$/.test(new URL(route.request().url()).hostname)?route.abort():route.continue();
try{
 for(const config of [{width:1440,height:950,ar:false,dark:false},{width:1440,height:950,ar:true,dark:true},{width:390,height:844,ar:false,dark:true},{width:320,height:760,ar:true,dark:false}]){
  const {width,height,ar,dark}=config;
  const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
  await context.route('**/*',blockWrites);
  await context.addInitScript(({ar,dark,id,index,sku})=>{
   localStorage.setItem('dm.analytics-consent.v1','denied');
   localStorage.setItem('dm.appearance',dark?'dark':'light');
   localStorage.setItem('dm.shop.v2',JSON.stringify({locale:ar?'ar':'en',cart:[{productId:id,variant:index,quantity:1}],wishlist:[id+':'+sku],compare:[]}));
  },{...config,id:watch.id,index,sku:'DM-001-02'});
  page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(base+(ar?'/ar':'/'),{waitUntil:'domcontentloaded'});
  await page.locator('dialog.brand-reveal[open]').waitFor();
  await page.evaluate(()=>document.querySelector('.brand-reveal').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=150}));
  const logo=page.locator('.brand-reveal-signature');
  assert.equal(await logo.evaluate(e=>e.tagName.toLowerCase()),'svg');
  assert.equal(await logo.getAttribute('aria-hidden'),'true');
  assert.equal(await logo.locator('image').getAttribute('href'),'/brand.svg');
  const box=await logo.boundingBox();assert.ok(Math.abs(box.width-Math.min(265,width*.62))<1);assert.ok(Math.abs(box.height-box.width*108/265)<1);assert.ok(Math.abs(box.x+box.width/2-width/2)<1);assert.ok(Math.abs(box.y+box.height/2-height/2)<1);
  await page.screenshot({path:out+'/intro-'+(ar?'ar':'en')+'-'+width+'.png'});
  if(width<700)await page.keyboard.press('Escape');else{await page.evaluate(()=>document.querySelector('.brand-reveal').getAnimations({subtree:true}).forEach(a=>a.play()));await page.locator('dialog.brand-reveal[open]').waitFor({state:'detached'});}
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('dm.brand-reveal.v1')),'seen');
  for(const [href,label] of [['/cart',ar?'حقيبة التسوّق':'Shopping bag'],['/wishlist',ar?'المفضّلة':'Wishlist']]){
   const link=page.locator('header a[href="'+href+'"]');assert.equal(await link.locator('.count').innerText(),'1');assert.ok((await link.textContent()).includes(label));assert.equal(await link.getAttribute('aria-label'),label);
  }
  const eager=await page.evaluate(()=>[...document.images].filter((image,index)=>index>0&&image.getAttribute('loading')!=='lazy').map(image=>image.src));assert.deepEqual(eager,[],'Only the primary header logo may load eagerly at the top');
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('dm.shop.v2')));assert.equal(state.cart[0].productId,watch.id);assert.equal(state.cart[0].variant,index);assert.equal(state.cart[0].quantity,1);assert.deepEqual(state.wishlist,[watch.id+':DM-001-02']);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(700);assert.equal(await page.locator('dialog.brand-reveal[open]').count(),0,'Opening animation runs once per session');
  report.cases.push({...config,svgLogo:true,sameMarkAndDimensions:true,autoCloseOrEscape:true,oncePerSession:true,descriptiveBagAndWishlistCounters:true,unexpectedEagerImages:0,shoppingStateUnchanged:true});await context.close();
 }
 const context=await browser.newContext({reducedMotion:'reduce'});await context.route('**/*',blockWrites);page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('header.site-header').waitFor();await page.waitForTimeout(700);assert.equal(await page.locator('dialog.brand-reveal[open]').count(),0);report.reducedMotionSkipsOpening=true;await context.close();assert.deepEqual(report.errors,[]);report.passed=true;
}catch(error){report.failure=error.stack;process.exitCode=1;await page?.screenshot({path:out+'/failure.png'}).catch(()=>{});}finally{writeFileSync(out+'/validation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();}
