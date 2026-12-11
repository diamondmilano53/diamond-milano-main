import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {startTestServer} from './server.mjs';
const root=new URL('../',import.meta.url);
const catalogue=JSON.parse(await readFile(new URL('config/catalogue.json',root),'utf8'));
const source=await readFile(new URL('src/commerce.js',root),'utf8');
const {validateOrderDetails,formatOrderRequest}=vm.runInNewContext(source+';({validateOrderDetails,formatOrderRequest})');
const valid={fullName:'Test Customer',phone:'+965 9999 9999',email:'test@example.invalid',country:'Kuwait',city:'Test City',area:'Test Area',block:'1',street:'Test Street',building:'10',floor:'2',unit:'3',postal:'10000',notes:'Test delivery note',consent:true};
assert.equal(Object.keys(validateOrderDetails(valid)).length,0);
assert.equal(Object.keys(validateOrderDetails({...valid,phone:'٩٩٩٩٩٩٩٩'})).length,0);
assert(validateOrderDetails({...valid,fullName:'  '}).fullName);
assert(validateOrderDetails({...valid,phone:'123'}).phone);
assert(validateOrderDetails({...valid,notes:'a'.repeat(301)}).notes);
assert(validateOrderDetails({...valid,consent:false}).consent);
const message=formatOrderRequest(valid,[{name:'Sport Square',sku:'DM-007-02',finish:'Two-tone · black',quantity:2}],{reference:'DM-TEST',currency:'KWD'});
for(const expected of ['Test Customer','Test Street','DM-007-02','2 ×','No payment has been made'])assert(message.includes(expected));
assert(formatOrderRequest(valid,[{name:'Watch',sku:'DM-TEST',finish:'Blue',quantity:2,price:'12.500'}],{reference:'DM-TEST'}).includes('Items subtotal: KWD 25.000'));
assert.equal(new Set(Object.values(catalogue.images).map(image=>image.sha256)).size,208);
assert.equal(catalogue.products.flatMap(item=>item.variants.flatMap(variant=>variant.images)).length,208);
assert.equal(catalogue.products.find(item=>item.id==='forma').category,'women');
assert.equal(catalogue.products.find(item=>item.id==='integrated-round').category,'women');
assert.equal(catalogue.products.reduce((total,item)=>total+item.variants.length,0),163);
const modelImages=JSON.parse(await readFile(new URL('assets/editorial/model-generation.json',root),'utf8')).images;
assert.equal(modelImages.length,28);
assert.equal(new Set(modelImages.map(item=>item.id)).size,28);
for(const item of catalogue.products){
 const model=modelImages.find(image=>image.id===item.id);assert(model,'A model photograph exists for '+item.name);
 assert((await readFile(new URL('assets/editorial/'+model.file,root))).length>10000,'The model photograph is saved in the project');
}
for(const id of ['forma','integrated-round'])assert.equal(modelImages.find(image=>image.id===id).casting,'female');
if(process.argv.includes('--unit')){console.log('PASS order validation, canonical message totals, source-photo coverage and 28 saved styling assets');process.exit(0)}
const server=await startTestServer();
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 page.on('pageerror',error=>errors.push(error.message));
 for(const item of catalogue.products){
  assert.equal((await fetch(server.base+'/watches/'+item.slug,{method:'HEAD'})).status,200);
  assert.equal((await fetch(server.base+'/magazine/watch-'+item.slug,{method:'HEAD'})).status,200);
  await page.goto(server.base+'/watches/'+item.slug);
  await page.locator('#shop-options button').first().waitFor();
  assert.equal(await page.locator('#shop-options button').count(),item.variants.length);
  for(let index=0;index<item.variants.length;index++){
   const variant=item.variants[index];await page.locator('#shop-options button').nth(index).click();
   const selectedReference=await page.locator('#shop-reference').innerText();
   assert(selectedReference.includes(variant.sku),item.id+' finish '+index+': expected '+variant.sku+', saw '+selectedReference);
   assert.equal(await page.locator('#shop-thumbnails button').count(),variant.images.length);
   assert(await page.locator('#shop-photo').evaluate((image,key)=>image.getAttribute('src')===window.dmAssets.catalogue.images[key],variant.images[0]),'The selected finish uses its own supplied photograph');
   assert.equal(await page.locator('#product-aplus').getAttribute('data-sku'),variant.sku);
   for(const role of ['dial','bracelet'])assert.equal(await page.locator('[data-detail-role="'+role+'"]').getAttribute('data-photo'),variant.images[0],variant.sku+' has its own '+role+' detail');
   assert.equal(await page.locator('[data-detail-role="information"]').count(),1);
  }
  assert(await page.locator('.model-presentation img').first().evaluate((image,id)=>image.getAttribute('src')===window.dmAssets.editorial['model-'+id],item.id));
 }
 await page.goto(server.base+'/collection');
 await page.locator('.collection-watch').first().waitFor();
 assert.equal(await page.locator('.collection-watch').count(),28,'All 28 grouped designs are available');
 await page.locator('#catalogue-view').selectOption('product');
 assert.equal(await page.locator('.collection-watch [data-campaign]').count(),0);
 await page.locator('#catalogue-view').selectOption('wrist');
 assert.equal(await page.locator('.collection-watch [data-campaign]').count(),28);
 await page.locator('#catalogue-search').fill('unlikely-no-watch-match');assert.equal(await page.locator('.collection-watch').count(),0);
 assert(await page.locator('#collection-empty').isVisible());await page.locator('#catalogue-search').fill('');
 await page.locator('#catalogue-edit').selectOption('men');assert((await page.locator('.collection-watch').count())<28);
 await page.locator('#catalogue-edit').selectOption('all');
 await page.goto(server.base+'/watches/sport-square');
 await page.locator('#shop-options button').nth(1).click();
 assert.match(await page.locator('#shop-reference').innerText(),/DM-007-02/);
 await page.locator('#shop-thumbnails button').nth(1).click();
 await page.locator('#shop-photo').evaluate(image=>image.decode());
 await page.locator('#shop-quantity').fill('2');await page.locator('.shop-actions [data-act="order-photographed"]').click();
 await page.locator('#order-form button[type="submit"]').click();
 assert.equal(await page.locator('#order-fullName').getAttribute('aria-invalid'),'true');
 for(const [key,value] of Object.entries(valid)){if(key!=='consent')await page.locator('#order-'+key).fill(value);}
 await page.locator('#order-form button[type="submit"]').click();assert.equal(await page.locator('#order-consent').getAttribute('aria-invalid'),'true');
 await page.locator('#order-consent').check();await page.locator('#order-form button[type="submit"]').click();
 const href=new URL(await page.locator('#order-whatsapp').getAttribute('href'));
 assert.equal(href.hostname,'wa.me');assert.equal(href.pathname,'/96595536453');
 assert.equal(new URL(await page.locator('#order-whatsapp-alternate').getAttribute('href')).pathname,'/918719075552');
 const body=href.searchParams.get('text');
 for(const expected of ['Test Customer','Test Street','DM-007-02','2 ×','No payment has been made'])assert(body.includes(expected));
 const stored=await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}));
 assert(!stored.includes('Test Customer')&&!stored.includes('Test Street')&&!stored.includes('9999 9999'),'Customer details are not persisted');
 await page.locator('#close').click();await page.locator('#drawer').waitFor({state:'hidden'});
 await page.goto(server.base+'/cart');assert.match(await page.locator('#cart-items').innerText(),/DM-007-02/);
 await page.locator('.cart-quantity').fill('3');await page.locator('.cart-quantity').press('Tab');await page.reload();assert.equal(await page.locator('.cart-quantity').inputValue(),'3');
 await page.locator('[data-act="checkout"]').click();assert.equal(await page.locator('#order-fullName').inputValue(),'');await page.locator('#close').click();await page.locator('#drawer').waitFor({state:'hidden'});
 await page.goto(server.base+'/watches/justdate?variant=10');
 await page.waitForFunction(()=>document.querySelector('#juste-stage').dataset.ready==='true');
 assert.match(await page.locator('#shop-reference').innerText(),/DM-002-11/,'A cart link preserves an additional photographed finish');
 await page.goto(server.base+'/magazine');
 assert.equal(await page.locator('#info-page .magazine-card').count(),31);
 await page.locator('a[href="/magazine/watch-crash"]').click();
 assert.match(await page.locator('#info-title').innerText(),/Crash/);
 await page.locator('.story-product-link').click();await page.waitForURL('**/watches/crash');
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(server.base+'/');await page.waitForFunction(()=>document.querySelector('#juste-stage').dataset.ready==='true');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' home fits');
  assert.equal(await page.locator('#home-aplus .aplus-card').count(),4);
  await page.locator('#home-aplus summary').first().click();assert(await page.locator('#home-aplus details').first().evaluate(node=>node.open));
  await page.locator('#lang').click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' Arabic fits');
  await page.locator('#site-menu summary').click();await page.locator('#site-menu [data-edit="women"]').click();await page.waitForURL('**/collection?edit=women');
  assert.equal(await page.locator('#catalogue-edit').inputValue(),'women');
  await page.locator('#lang').click();
 }
 assert.deepEqual(errors,[]);
 const stackPage=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
 await stackPage.goto(server.base+'/watches/sport-square');
 await stackPage.waitForFunction(()=>document.documentElement.dataset.opening==='complete');
 await stackPage.locator('.model-presentation').first().evaluate(element=>scrollTo(0,scrollY+element.getBoundingClientRect().top+200));
 const firstPanel=await stackPage.locator('.model-presentation').first().boundingBox();
 assert(firstPanel.y>=100&&firstPanel.y<=150,'First A+ panel sticks below the navigation');
 const navigation=await stackPage.locator('.head-row').boundingBox();assert(navigation.y>=0&&navigation.y<40,'Navigation remains available during stacked scrolling');
 await stackPage.close();
 console.log('PASS full catalog, finish galleries, search, navigation, A+ expansion, validated WhatsApp order, cart quantities and customer-data privacy');
}finally{await browser.close();await server.stop()}
