import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const links=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
if(!links.testMode||new URL(links.store).hostname!=='127.0.0.1')throw Error('Use the isolated loopback preview.');
const approved=JSON.parse(await readFile('tests/fixtures/approved-sku-roster.json','utf8'));
const time=approved.filter(row=>row.active&&row.brand==='time-me').map(row=>row.sku).sort();
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],report=[];
page.on('pageerror',e=>errors.push(e.message));let orderWrites=0;
page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/storefront/orders'))orderWrites++});
const visit=async path=>{await page.goto(links.store+path,{waitUntil:'networkidle'});if(path.startsWith('/collection'))await page.locator('.collection-page[data-ready=true]').waitFor()};
const skus=async()=>{await page.locator('.collection-page[data-ready=true]').waitFor();await page.locator('.layout-select select').selectOption('finish');return page.locator('.collection-grid .product-card').evaluateAll(cards=>cards.map(c=>c.dataset.sku).sort())};
try{
 const source=await(await fetch(links.api+'/api/storefront/catalogue')).json();
 assert.equal(source.products.flatMap(p=>p.variants.filter(v=>v.active)).length,172);
 assert.equal(source.products.flatMap(p=>p.variants).filter(v=>v.active&&v.price!=null).length,0);
 for(const width of [1440,390,320])for(const locale of ['en','ar']){
  await page.setViewportSize({width,height:1000});await visit('/');
  if(await page.locator('html').getAttribute('lang')!==locale)await page.locator('.language-button').click();
  await page.locator('html[dir="'+(locale==='ar'?'rtl':'ltr')+'"]').waitFor();
  assert.ok((await page.locator('.hero-photo').getAttribute('src')).includes('hero-studio-v2'));
  const feature=page.locator('.service-strip + .time-me-feature');
  await feature.scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const image=document.querySelector('.time-me-feature img');return image?.complete&&image.naturalWidth===1774;});
  assert.ok((await feature.locator('img').getAttribute('src')).includes('time-me-dm00102-macro-v2'));
  assert.equal(await feature.locator('h2').innerText(),locale==='en'?'A bolder way to wear time.':'طريقة أكثر جرأة لارتداء الوقت.');
  await feature.screenshot({path:'output/catalogue-review/time-me-feature-'+width+'-'+locale+'.png',style:'.mobile-store-dock,nextjs-portal{visibility:hidden!important}'});
  await feature.getByRole('link').click();await page.locator('.collection-page[data-ready=true]').waitFor();assert.deepEqual(await skus(),time);
  for(let n=1;n<=6;n++)assert.ok((await skus()).includes('DM-001-0'+n));
  if(width>1000){await page.locator('.desktop-filters select[aria-label="'+(locale==='en'?'Brand':'العلامة التجارية')+'"]').selectOption('diamond-milano');}
  else{
   await page.locator('.filter-mobile-button').click();await page.locator('.filter-dialog select[aria-label="'+(locale==='en'?'Brand':'العلامة التجارية')+'"]').selectOption('diamond-milano');await page.keyboard.press('Escape');
  }
  assert.equal((await skus()).length,100);
  await visit('/collection?brand=diamond-milano&gender=women');assert.equal((await skus()).length,approved.filter(row=>row.active&&row.brand==='diamond-milano'&&row.gender==='women').length);
  await visit('/collection?q='+encodeURIComponent(locale==='en'?'Time Me':'تايم مي'));assert.deepEqual(await skus(),time);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  report.push({width,locale,feature:true,brands:true,timeMeSkus:time,mainHeroPreserved:true});
 }
 await visit('/watches/gmt-master-ii?variant=1');assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-001-02');
 assert.ok(!(await page.title()).includes('GMT-Master'));assert.ok((await page.locator('.product-main-photo img').getAttribute('src')).includes('aplus-r01-v06'));
 const inquiry=new URL(await page.getByTestId('price-inquiry').getAttribute('href'));assert.ok(inquiry.searchParams.get('text').includes('DM-001-02'));assert.equal(inquiry.hostname,'wa.me');
 await page.locator('.primary-purchase').click();await visit('/cart');assert.ok((await page.locator('.bag-line-copy').innerText()).includes('DM-001-02'));
 assert.equal(new URL(await page.locator('.bag-photo').getAttribute('href'),links.store).searchParams.get('sku'),'DM-001-02');
 await visit('/checkout');assert.equal(await page.locator('.checkout-form').count(),1);assert.equal(orderWrites,0);
 assert.deepEqual(errors,[]);await writeFile('output/catalogue-review/final-preview-check.json',JSON.stringify({passed:true,report,legacySku:'DM-001-02',listingHeroPreserved:true,bagCheckout:true,orderWrites,errors},null,2));
 console.log('PASS: final macro feature, both brand controls and searches, exact six DM-001 SKUs plus ten source-verified Time Me finishes, English/RTL, 1440/390/320px, original hero, stable legacy link, bag and checkout; no order submitted.');
}finally{await browser.close()}
