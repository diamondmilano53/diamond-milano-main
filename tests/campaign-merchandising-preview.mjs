import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const read=async f=>JSON.parse(await readFile(f,'utf8')),preview=await read('var/catalogue-review/private-preview.json'),manifest=await read('assets/campaigns/model-campaign-manifest-v1.json');
assert.ok(preview.testMode&&new URL(preview.store).hostname==='127.0.0.1');
for(const source of manifest.sources){assert.equal(createHash('sha256').update(await readFile(source.file)).digest('hex'),source.sourceSHA256);assert.equal(source.alteredOpaquePixels,0)}
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[],output='output/model-campaigns';await mkdir(output,{recursive:true});
try{
 for(const width of [320,390,768,1440])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});await context.addInitScript(locale=>{if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/api/storefront/orders',route=>{throw Error('No order may be created by campaign validation '+route.request().method())});
  await page.goto(preview.store,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width+' '+locale);
  await fits();const cards=page.locator('.for-them-campaign');assert.equal(await cards.count(),2);
  for(let i=0;i<2;i++){const card=cards.nth(i);await card.scrollIntoViewIfNeeded();await card.locator('img').evaluate(img=>img.decode());assert.equal(await card.getAttribute('data-campaign-sku'),i?'DM-003-01':'DM-002-01');assert.equal(await card.getAttribute('href'),'/collection?gender='+(i?'women':'men'))}
  const feature=page.locator('.time-me-trio');await feature.scrollIntoViewIfNeeded();await feature.locator('img').evaluate(img=>img.decode());
  const asset=manifest.timeMe[width<=700?'mobile':locale==='ar'?'desktopRtl':'desktop'];
  const bounds=await feature.locator('img').evaluate((img,asset)=>{const r=img.getBoundingClientRect(),s=Math.min(r.width/asset.width,r.height/asset.height);return asset.watches.map(b=>({left:r.left+(r.width-asset.width*s)/2+b.left*s,top:r.top+(r.height-asset.height*s)/2+b.top*s,right:r.left+(r.width-asset.width*s)/2+(b.left+b.width)*s,bottom:r.top+(r.height-asset.height*s)/2+(b.top+b.height)*s,frame:{left:r.left,top:r.top,right:r.right,bottom:r.bottom}}))},asset);
  const copy=await feature.locator('.time-me-copy').boundingBox();for(const b of bounds){assert.ok(b.left>=b.frame.left&&b.right<=b.frame.right&&b.top>=b.frame.top&&b.bottom<=b.frame.bottom,'Full watch in campaign');if(width<=700)assert.ok(copy.y+copy.height+3<b.top,'Copy clears watch on mobile');else assert.ok(locale==='ar'?copy.x>b.right+8:copy.x+copy.width+8<b.left,'Copy clears watches')}
  assert.equal(await feature.locator('a').getAttribute('href'),'/collection?brand=time-me');
  assert.equal(await page.locator('.brand-discovery-card').count(),2);for(const brand of ['diamond-milano','time-me'])assert.equal(await page.locator('.brand-discovery-card[data-brand="'+brand+'"]').getAttribute('href'),'/collection?brand='+brand);
  assert.equal(await page.locator('.launch-strip').count(),0);
  assert.equal(await page.locator('.home-hero + #categories .shortcut-price').count(),2);await fits();
  if(width===390||width===1440){const style='.site-header,.mobile-store-dock,.gulf-whatsapp{visibility:hidden!important}';await page.locator('.for-them-section').screenshot({path:output+'/models-'+width+'-'+locale+'.png',style});await feature.screenshot({path:output+'/time-me-'+width+'-'+locale+'.png',style});await page.locator('.brand-discovery').scrollIntoViewIfNeeded();await page.locator('.brand-discovery-card img').first().evaluate(img=>img.decode());await page.locator('.brand-discovery').screenshot({path:output+'/brands-'+width+'-'+locale+'.png',style})}
  await page.goto(preview.store+'/cart',{waitUntil:'networkidle'});assert.equal(await page.locator('.empty-bag-discovery a').count(),6);await fits();assert.deepEqual(errors,[]);
  report.push({width,locale,modelPanels:2,wholeWatches:true,brandLinks:true,emptyBagChoices:6,errors});await context.close();
 }
 await writeFile(output+'/validation.json',JSON.stringify(report,null,2));console.log('PASS: campaign imagery, exact watch sources, complete frames, copy spacing, gender/brand destinations and empty-bag discovery at phone/tablet/desktop widths in both languages.');
}finally{await browser.close()}
