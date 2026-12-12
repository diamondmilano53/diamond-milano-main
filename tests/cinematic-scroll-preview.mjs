import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const preview=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(preview.testMode&&new URL(preview.store).hostname==='127.0.0.1');
const source=await readFile('web/src/data/products.json'),hash=createHash('sha256').update(source).digest('hex');
const output='output/cinematic-scroll',report=[];await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const effects=['layered-parallax','pinned-heading','3d-card-zoom','line-by-line-reveal','sideways-text','card-arc-carousel','fixed-3d-model','stacking-cards','focus-frame-slider','scroll-triggered-demo'];
try{
 for(const width of [1440,768,390])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'no-preference',isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(locale=>{sessionStorage.setItem('dm.brand-reveal.v1','seen');localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[],writes=[];
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/api/storefront/orders',route=>{writes.push(route.request().url());return route.abort()});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+width+' '+locale);
  const jump=async top=>{await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),top);await page.waitForTimeout(160)};
  const topOf=async selector=>page.locator(selector).evaluate(el=>scrollY+el.getBoundingClientRect().top);
  const snapshot=async(name,selector)=>{await page.locator(selector).scrollIntoViewIfNeeded();await page.waitForTimeout(180);await page.locator(selector).screenshot({path:output+'/'+name+'-'+width+'-'+locale+'.png',style:'.site-header,.gulf-whatsapp{visibility:hidden!important}'})};
  try{
   await page.goto(preview.store,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();
   await page.waitForFunction(mode=>document.documentElement.dataset.cinematicMotion===mode,width>900?'full':'compact');await fits();
   for(const effect of effects)assert.ok(await page.locator('[data-motion-effect~="'+effect+'"]').count(),effect+' exists');
   const heroTop=await topOf('.gulf-campaign');await jump(heroTop-200);
   const before=await page.locator('.hero-art').evaluate(el=>getComputedStyle(el).translate);await jump(heroTop+150);
   const after=await page.locator('.hero-art').evaluate(el=>getComputedStyle(el).translate);
   if(width>900)assert.notEqual(before,after,'Layered hero parallax follows scroll');
   const sideTop=await topOf('.sideways-signature');await jump(sideTop-800);
   const textBefore=await page.locator('.sideways-signature>div').evaluate(el=>getComputedStyle(el).transform);await jump(sideTop-250);
   const textAfter=await page.locator('.sideways-signature>div').evaluate(el=>getComputedStyle(el).transform);assert.notEqual(textBefore,textAfter,'Sideways text follows scroll');

   const scene=page.locator('#signature-in-motion'),sceneTop=await topOf('#signature-in-motion'),height=await scene.evaluate(el=>el.offsetHeight),header=await page.locator('.site-header').evaluate(el=>el.offsetHeight+18);
   assert.equal(await page.locator('.motion-finish-choices button').count(),3);
   if(width>900){
    await jump(sceneTop-header+20);const y1=(await page.locator('#signature-motion-heading').boundingBox()).y;
    const span=height-950+header;await jump(sceneTop-header+span*.46);
    const y2=(await page.locator('#signature-motion-heading').boundingBox()).y;assert.ok(Math.abs(y1-y2)<3,'Pinned heading stays in place');
    await page.waitForFunction(()=>document.querySelector('.motion-watch-link').dataset.sku==='DM-002-03');
    const matrix=await page.locator('.emblem-object').evaluate(el=>getComputedStyle(el).transform);assert.match(matrix,/matrix3d/,'Brand emblem has actual CSS 3D depth');
    assert.notEqual(await page.locator('.motion-focus-frame').evaluate(el=>getComputedStyle(el).transform),'none');
   }else{await scene.scrollIntoViewIfNeeded();assert.equal(await page.locator('.scroll-watch-stage').evaluate(el=>getComputedStyle(el).position),'static')}
   await page.locator('.motion-finish-choices button').nth(2).click();
   assert.equal(await page.locator('.motion-watch-link').getAttribute('data-sku'),'DM-002-14');assert.match(await page.locator('.motion-watch-link').getAttribute('href'),/sku=DM-002-14/);
   const active=page.locator('.motion-photo[data-active=true] img');assert.match(await active.getAttribute('alt'),/DM-002-14/);await active.evaluate(img=>img.decode());
   await jump((await page.evaluate(()=>scrollY))+80);assert.equal(await page.locator('.motion-watch-link').getAttribute('data-sku'),'DM-002-14','An explicit finish choice takes priority over the scroll demo');
   assert.match(await page.locator('.motion-watch-price').innerText(),/KWD 10\.000/);
   if(width>900)await page.locator('.scroll-watch-stage').screenshot({path:output+'/pinned-story-'+width+'-'+locale+'.png',style:'.site-header,.gulf-whatsapp{visibility:hidden!important}'});
   else await snapshot('watch-story','#signature-in-motion');

   await page.locator('#collection-features').scrollIntoViewIfNeeded();await fits();
   if(width>900)assert.equal(await page.locator('.collection-poster').first().evaluate(el=>getComputedStyle(el).position),'sticky');
   await snapshot('collection-stack','#collection-features');

   await page.locator('.arc-watch-section').scrollIntoViewIfNeeded();await page.waitForTimeout(150);const arc=page.locator('.arc-watch-viewport');
   assert.equal(await arc.locator('.product-card').count(),6);const left=await arc.evaluate(el=>el.scrollLeft);
   await page.getByRole('button',{name:locale==='ar'?'الساعات التالية':'Next watches',exact:true}).click();
   await page.waitForFunction(before=>Math.abs(document.querySelector('.arc-watch-viewport').scrollLeft-before)>10,left);
   await arc.focus();await page.keyboard.press(locale==='ar'?'ArrowLeft':'ArrowRight');
   assert.ok(await arc.locator('.arc-card-shell').evaluateAll(els=>els.some(el=>parseFloat(el.style.getPropertyValue('--arc-angle'))!==0)));
   await snapshot('arc-carousel','.arc-watch-section');await fits();

   await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.documentElement.dataset.cinematicMotion==='off');
   assert.equal(await page.locator('.scroll-watch-stage').evaluate(el=>getComputedStyle(el).position),'static');
   assert.equal(await page.locator('.collection-poster').first().evaluate(el=>getComputedStyle(el).position),'static');
   assert.equal(await page.locator('.emblem-object').evaluate(el=>getComputedStyle(el).transform),'none');
   assert.equal(await arc.locator('.arc-watch-card').first().evaluate(el=>getComputedStyle(el).transform),'none');
   assert.equal(await page.locator('[data-motion-line]').first().evaluate(el=>getComputedStyle(el).opacity),'1');
   await page.locator('.motion-finish-choices button').first().click();assert.equal(await page.locator('.motion-watch-link').getAttribute('data-sku'),'DM-002-01');
   await fits();const href=await page.locator('.motion-watch-link').getAttribute('href');await page.goto(preview.store+href,{waitUntil:'networkidle'});
   assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-002-01');assert.equal(await page.locator('html').getAttribute('data-cinematic-motion'),null,'Homepage motion cleans up on product routes');
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   report.push({width,locale,effects:effects.length,exactFinishLinks:true,priceBinding:true,reducedMotion:true,cleanup:true,errors,writes});console.log('PASS cinematic motion',width,locale);
  }catch(error){await page.screenshot({path:output+'/failure-'+width+'-'+locale+'.png',fullPage:false});throw error}finally{await context.close()}
 }
 const reduced=await browser.newContext({reducedMotion:'reduce',viewport:{width:320,height:800}}),page=await reduced.newPage();
 await page.goto(preview.store,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.documentElement.dataset.cinematicMotion==='off');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await page.locator('.brand-reveal[open]').count(),0);await reduced.close();
 assert.equal(createHash('sha256').update(await readFile('web/src/data/products.json')).digest('hex'),hash,'Product records were not changed');
 await writeFile(output+'/validation.json',JSON.stringify({contexts:report,sourceCatalogueUnchanged:true,realOrders:0,messagesSent:0},null,2));
}finally{await browser.close()}
