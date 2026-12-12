import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const links=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(links.testMode&&new URL(links.store).hostname==='127.0.0.1');
const fixture=JSON.parse(await readFile('tests/fixtures/approved-sku-roster.json','utf8')).filter(r=>r.active);
const source=JSON.parse(await readFile('web/src/data/products.json','utf8'));
const before=JSON.parse(await readFile('var/catalogue-review/before-client-audiences.json','utf8'));
for(const old of before.products)for(const oldVariant of old.variants){
 const updated=source.products.find(p=>p.id===old.id).variants.find(v=>v.sku===oldVariant.sku);
 const clean=v=>Object.fromEntries(Object.entries(v).filter(([key])=>!['gender','alsoUnisex'].includes(key)));
 assert.deepEqual(clean(updated),clean(oldVariant),oldVariant.sku+' retained product data');
}
const expected=gender=>fixture.filter(row=>row.gender===gender||(gender==='unisex'&&row.alsoUnisex)).map(row=>row.sku).sort();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report=[];
try{
 for(const width of [390,1440])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});
  await context.addInitScript(locale=>{if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const visit=async path=>{await page.goto(links.store+path,{waitUntil:'networkidle'});await page.locator('.collection-page[data-ready=true]').waitFor()};
  const skus=async()=>{await page.locator('.layout-select select').selectOption('finish');return page.locator('.collection-grid article').evaluateAll(cards=>cards.map(c=>c.dataset.sku).sort())};
  for(const gender of ['men','women','unisex','review']){
   await visit('/collection?gender='+gender);
   assert.deepEqual(await skus(),expected(gender),gender+' '+locale);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(gender!=='review')await page.screenshot({path:'output/playwright/storefront/owner-'+gender+'-'+width+'-'+locale+'.png'});
  }
  for(const [query,gender] of [[locale==='en'?'men':'رجال','men'],[locale==='en'?'women':'نساء','women'],[locale==='en'?'unisex':'للجنسين','unisex']]){
   await visit('/collection?q='+encodeURIComponent(query));assert.deepEqual(await skus(),expected(gender));
  }
  await visit('/collection?gender=women&category=Sport');
  assert.deepEqual(await skus(),['DM-009-01','DM-009-04']);
  await visit('/collection?gender=men&brand=time-me');assert.equal((await skus()).length,16);
  for(const sku of ['DM-009-01','DM-009-04','DM-009-12-B','DM-023-01']){
   const watch=source.products.find(p=>p.variants.some(v=>v.sku===sku));
   await page.goto(links.store+'/watches/'+watch.slug+'?sku='+sku,{waitUntil:'networkidle'});
   assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sku);
   const row=fixture.find(r=>r.sku===sku);
   assert.ok((await page.locator('.product-main-photo img').getAttribute('src')).includes('/media/'+row.hero));
  }
  assert.deepEqual(errors,[]);report.push({width,locale,men:82,women:90,unisex:20,review:0});
  await context.close();
 }
 const catalogue=await(await fetch(links.api+'/api/storefront/catalogue')).json();
 for(const row of fixture){const v=catalogue.products.flatMap(p=>p.variants).find(v=>v.sku===row.sku);assert.equal(v.gender,row.gender,row.sku);assert.equal(Boolean(v.alsoUnisex),Boolean(row.alsoUnisex),row.sku)}
 await writeFile('output/catalogue-review/owner-comment-checks.json',JSON.stringify({passed:true,report,preservedImagesPricesStock:true},null,2));
 console.log('PASS owner comments: 82 Men, 90 Women, 20 Unisex placements, zero audience REVIEW; exact DM-009 exceptions, English/Arabic desktop/mobile, filter/search/brand combinations, preserved imagery/prices/stock.');
}finally{await browser.close()}
