import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const preview=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(preview.testMode&&new URL(preview.store).hostname==='127.0.0.1');
const catalogue=await(await fetch(preview.api+'/api/storefront/catalogue')).json();
const watch=catalogue.products.find(p=>p.variants.some(v=>v.sku==='DM-004-01'));
const source=await readFile('web/src/data/products.json'),before=createHash('sha256').update(source).digest('hex');
const output='output/gallery-cleanup';await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[];
try{
 for(const width of [1440,768,390])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference',isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(locale=>{sessionStorage.setItem('dm.brand-reveal.v1','seen');if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await context.route('**/api/storefront/orders',route=>route.abort());
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width+' '+locale);
  const clean=async()=>{const copy=await page.locator('body').innerText();assert.doesNotMatch(copy,/Studio interpretation|Replica design|Product reference|تصوّر استوديو|تصميم مقلّد|مرجع المنتج/i)};
  const visit=async path=>{await page.goto(preview.store+path,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();await fits();await clean()};
  await visit('/');assert.equal(await page.locator('.campaign-controls,.campaign-dots,.gulf-ticker button').count(),0);
  assert.ok(await page.evaluate(()=>Boolean(document.querySelector('.gulf-campaign').compareDocumentPosition(document.querySelector('#categories'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  await page.locator('.hero-art video').evaluate(async video=>{const poster=new Image();poster.src=video.poster;await poster.decode()});
  assert.equal(await page.locator('.hero-art video').evaluate(video=>video.paused),true);
  await page.locator('.gulf-campaign').screenshot({path:output+'/hero-'+width+'-'+locale+'.png',style:'.site-header,.gulf-whatsapp{visibility:hidden!important}'});
  await visit('/watches/'+watch.slug+'?sku=DM-004-01');assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-004-01');
  const selected=watch.variants.find(v=>v.sku==='DM-004-01'),ids=[...new Set([...selected.images,selected.aplus?.bannerImage,selected.aplus?.detailImage].filter(id=>id&&catalogue.images[id]))];
  assert.equal(await page.locator('.product-photo-card').count(),ids.length);assert.ok(ids.length>1);
  const images=await page.locator('.product-photo-card button>img').evaluateAll(els=>els.map(img=>img.getAttribute('src')));assert.deepEqual(images,ids.map(id=>catalogue.images[id]));
  assert.equal(await page.locator('.product-reference,.product-nature,.image-origin').count(),0);
  const cards=page.locator('.product-photo-card');assert.equal(await cards.first().evaluate(el=>getComputedStyle(el).position),'sticky');
  const secondTop=await cards.nth(1).evaluate(el=>scrollY+el.getBoundingClientRect().top),header=await page.locator('.site-header').evaluate(el=>el.offsetHeight+22);
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),secondTop-header+12);await page.waitForTimeout(350);
  const first=await cards.first().boundingBox(),second=await cards.nth(1).boundingBox();assert.ok(second.y<first.y+first.height,'Photos overlap as a scrolling stack');
  await page.screenshot({path:output+'/gallery-stack-'+width+'-'+locale+'.png'});
  console.log('Checking stacked zoom',width,locale);await page.locator('.product-stack-photo').first().click();const open=page.locator('.photo-viewer[open]');await open.waitFor();
  assert.equal(await open.locator('.viewer-frame img').getAttribute('src'),catalogue.images[ids[1]]);await open.locator('.viewer-scale').click();
  await page.keyboard.press('Escape');await open.waitFor({state:'hidden'});assert.ok(await page.locator('.product-stack-photo').first().evaluate(el=>el===document.activeElement));
  await page.locator('.product-thumbnails button').nth(1).click();await page.waitForFunction(src=>document.querySelector('.product-main-photo img').getAttribute('src')===src,catalogue.images[ids[1]]);
  await page.locator('.product-main-photo').click();await open.waitFor();assert.equal(await open.locator('.viewer-frame img').getAttribute('src'),catalogue.images[ids[1]]);await page.keyboard.press('Escape');await open.waitFor({state:'hidden'});
  console.log('Checking finish selection',width,locale);await page.locator('.finish-options button').nth(1).click();await page.waitForURL('**/*sku=DM-004-02');await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-004-02');assert.equal(await page.locator('.product-price bdi').innerText(),'KWD 10.000');
  const next=watch.variants.find(v=>v.sku==='DM-004-02');assert.equal(await page.locator('.product-main-photo img').getAttribute('src'),catalogue.images[next.images[0]]);
  console.log('Checking selected finish in bag',width,locale);await page.locator('.primary-purchase').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('dm.shop.v2')||'{}').cart?.length===1);await visit('/cart');assert.match(await page.locator('.bag-line').innerText(),/DM-004-02/);assert.match(await page.locator('.bag-summary').innerText(),/KWD 10.000/);
  await visit('/checkout');assert.match(await page.locator('.checkout-item').innerText(),/DM-004-02/);assert.match(await page.locator('.checkout-selection').innerText(),/KWD 10.000/);
  await page.emulateMedia({reducedMotion:'reduce'});await visit('/watches/'+watch.slug+'?sku=DM-004-01');assert.equal(await cards.first().evaluate(el=>getComputedStyle(el).position),'relative');
  await fits();assert.deepEqual(errors,[]);report.push({width,locale,heroUpdated:true,categoriesBelowHero:true,captionsRemoved:true,referenceRowRemoved:true,stackedPhotos:ids.length,secondaryZoom:true,selectedFinishPreserved:true,pricePreserved:true,reducedMotion:true,errors});await context.close();console.log('PASS gallery cleanup',width,locale);
 }
 assert.equal(createHash('sha256').update(await readFile('web/src/data/products.json')).digest('hex'),before);await writeFile(output+'/validation.json',JSON.stringify({contexts:report,catalogueUnchanged:true,ordersSubmitted:0},null,2));
}finally{await browser.close()}
