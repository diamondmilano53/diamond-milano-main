import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url),{publicName}=require('../api/src/services/watch-identity');
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const links=await read('var/catalogue-review/private-preview.json');
assert.ok(links.testMode&&new URL(links.store).hostname==='127.0.0.1');
const source=await read('web/src/data/products.json'),editorial=await read('web/src/data/watch-editorial.json');
const report={scope:'Private loopback preview only; no real orders or messages',routes:[],media:[],magazines:[],browser:[],surfaces:{visible:[],alt:[],controls:[]}};
async function readResponse(url,options) {
 for(let attempt=0;attempt<4;attempt++){
  const response=await fetch(url,options);
  if(response.status!==429)return response;
  const wait=Math.min(60000,Math.max(1000,Number(response.headers.get('retry-after')||'30')*1000+250));
  console.log(`Respecting the preview read limit; retrying after ${Math.ceil(wait/1000)}s`);
  await new Promise(resolve=>setTimeout(resolve,wait));
 }
 throw Error('Preview remains rate-limited: '+url);
}
const output='output/content-cleanup';await mkdir(output+'/screenshots',{recursive:true});
const forbidden=['photographed finish','photographed dial finishes','supplied product photographs','supplied design and finish','no shipping promise is assumed','confirm with store','material to confirm','size to confirm','replay logo reveal'];
const arabicForbidden=['اللون المصور','ألوان الميناء المصورة'];
const normal=text=>text.normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640]/g,'').toLowerCase();
const check=(text,surface,url)=>{
 const found=[...forbidden,...arabicForbidden].filter(word=>normal(text).includes(word));
 assert.deepEqual(found,[],surface+' '+url);
 report.surfaces[surface].push({url,forbiddenMatches:found,studioInterpretationRetained:/studio interpretation|تصوّر استوديو/.test(text)});
};
const catalogue=await (await readResponse(links.api+'/api/storefront/catalogue')).json();
const finishes=catalogue.products.flatMap(watch=>watch.variants.filter(v=>v.active!==false).map(variant=>({watch,variant,path:'/watches/'+(watch.id==='timeme'?'time-me-sport-watch':watch.slug)+'?sku='+encodeURIComponent(variant.sku)})));
assert.equal(finishes.length,172);
const before=await read('var/content-cleanup/api-before.json');
const bindings=c=>c.products.map(p=>({id:p.id,nativeId:p.nativeId,slug:p.slug,variants:p.variants.map(v=>({sku:v.sku,nativeId:v.nativeId,active:v.active,price:v.price,stock:v.stock,images:v.images,gender:v.gender,brand:v.brand,edition:v.edition}))}));
assert.deepEqual(bindings(catalogue),bindings(before),'Preserve live identities, prices, stock, image assignments and audiences');
assert.ok(finishes.every(({variant})=>Object.keys(variant.specifications||{}).length===0));
assert.ok(catalogue.products.every(watch=>watch.specs.movement===null));

async function pool(items,task,limit=3){let index=0;await Promise.all(Array.from({length:limit},async()=>{while(index<items.length)await task(items[index++])}));}
const catalogueHash=createHash('sha256').update(JSON.stringify(catalogue.products)).digest('hex');
if(process.argv.includes('--resume-browser')){
 const prior=await read(output+'/route-media-validation.json');assert.equal(prior.catalogueHash,catalogueHash,'The catalogue changed; rerun HTTP/media checks');assert.equal(prior.status,'PASS');report.httpSummary=prior;console.log('Reusing the completed HTTP/media phase for the unchanged catalogue');
}else{
await pool(finishes,async({watch,variant,path})=>{
 const response=await readResponse(links.store+path);assert.equal(response.status,200,path);const html=await response.text();
 const match=html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);assert.ok(match,path+' product metadata');
 const product=JSON.parse(match[1]);assert.equal(product.sku,variant.sku);assert.equal(product.name,publicName(watch.sku,watch.name,variant));assert.equal(product.image,catalogue.images[variant.images[0]]);
 report.routes.push({sku:variant.sku,path,status:response.status,image:product.image});
});
for(const watch of catalogue.products)for(const variant of watch.variants.filter(v=>v.active===false)){
 const path='/watches/'+watch.slug+'?sku='+variant.sku;const response=await readResponse(links.store+path);assert.equal(response.status,404);report.routes.push({sku:variant.sku,path,status:404});
}
const imageIds=[...new Set(finishes.flatMap(({variant:v})=>[...v.images,...['dialImage','braceletImage','backImage','bannerImage','detailImage'].map(role=>v.aplus?.[role])].filter(Boolean)))];
await pool(imageIds,async id=>{
 const url=new URL(catalogue.images[id],links.store);assert.equal(url.hostname,'127.0.0.1','Use local media only');
 const response=await readResponse(url,{method:'HEAD'});assert.equal(response.status,200,id);assert.ok(response.headers.get('content-type')?.startsWith('image/'),id);report.media.push({id,status:200});
},4);
console.log(`PASS ${finishes.length} exact-finish routes, inactive routes and ${report.media.length} gallery/detail image URLs`);
 report.httpSummary={status:'PASS',catalogueHash,activeRoutes:172,inactiveRoutes:report.routes.filter(row=>row.status===404).length,imageURLs:report.media.length};
 await writeFile(output+'/route-media-validation.json',JSON.stringify(report.httpSummary,null,2)+'\n');
}

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const imageCache=new Map();
const sampleSkus=['DM-001-02','DM-002-01','DM-002-04-B','DM-009-01','DM-009-07','DM-009-07-B','DM-009-12','DM-009-12-B','DM-020-01','DM-020-04','DM-025-01','DM-026-01','DM-026-03-B'];
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],writes=[];
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/api/storefront/orders',route=>{if(route.request().method()==='POST'){writes.push('order');return route.abort()}return route.continue()});
  await context.route('https://wa.me/**',route=>{writes.push('WhatsApp');return route.abort()});
  // Routing order submissions disables browser caching. Honour the media cache
  // explicitly so a copy audit does not repeatedly download unchanged images.
  await context.route('**/media/**',async route=>{
   const url=route.request().url();let image=imageCache.get(url);
   if(!image){const response=await readResponse(url);assert.equal(response.status,200,url);image={status:200,contentType:response.headers.get('content-type'),body:Buffer.from(await response.arrayBuffer())};imageCache.set(url,image)}
   await route.fulfill(image);
  });
  const language=async ar=>{if(await page.locator('html').getAttribute('lang')!==(ar?'ar':'en'))await page.locator('.language-button').click();await page.waitForFunction(lang=>document.documentElement.lang===lang,ar?'ar':'en')};
  const scan=async()=>{
   check(await page.locator('body').innerText(),'visible',page.url());
   check((await page.locator('img').evaluateAll(images=>images.map(image=>image.alt))).join('\n'),'alt',page.url());
   check((await page.locator('[aria-label]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')))).join('\n'),'controls',page.url());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+page.url());
  };
  for(const sku of sampleSkus){
   const item=finishes.find(row=>row.variant.sku===sku);assert.ok(item,sku);
   await page.goto(links.store+item.path,{waitUntil:'networkidle'});
   for(const ar of [false,true]){
    await language(ar);assert.equal(await page.locator('h1').innerText(),publicName(item.watch.sku,item.watch.name,item.variant,ar));
    assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sku);
    assert.equal(await page.locator('[data-missing-specs]').getAttribute('data-missing-specs'),'10');
    assert.equal(await page.locator('.specifications dl>div').count(),3);
    assert.ok(decodeURIComponent(await page.locator('.product-information-gap a').getAttribute('href')).includes(sku));
    const image=page.locator('.product-main-photo img');assert.equal(await image.getAttribute('src'),catalogue.images[item.variant.images[0]]);
    await image.evaluate(image=>image.complete&&image.naturalWidth>0?Promise.resolve():new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject}));
    await scan();
    if(['DM-002-04-B','DM-026-01'].includes(sku))await page.screenshot({path:`${output}/screenshots/product-${sku}-${width}-${ar?'ar':'en'}.png`});
   }
   const sibling=item.watch.variants.find(v=>v.active!==false&&v.sku!==sku&&v.gender===item.variant.gender&&v.edition?.[0]===item.variant.edition?.[0]);
   if(sibling){await page.getByRole('button',{name:sibling.dial[1]+' · '+sibling.sku,exact:true}).click();await page.waitForURL(url=>url.searchParams.get('sku')===sibling.sku);assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sibling.sku);assert.equal(await page.locator('.product-main-photo img').getAttribute('src'),catalogue.images[sibling.images[0]])}
  }
  await page.goto(links.store+'/collection?movement=unconfirmed&material=Material%20to%20confirm&size=Size%20to%20confirm&gender=review',{waitUntil:'networkidle'});
  await page.locator('.collection-page[data-ready=true]').waitFor();
  for(const ar of [false,true]){await language(ar);await scan();assert.ok(!await page.locator('select option').evaluateAll(options=>options.some(option=>/confirm|unconfirmed|^review$|تأكيد/i.test(option.value+' '+option.textContent))));const total=await page.evaluate(ar=>new Intl.NumberFormat(ar?'ar':'en').format(172),ar);assert.ok((await page.locator('.collection-count').innerText()).includes(total));await page.screenshot({path:`${output}/screenshots/collection-${width}-${ar?'ar':'en'}.png`})}
  const magazines=width===390?catalogue.products:catalogue.products.filter(w=>['juste','sport-octagon'].includes(w.id));
  for(const watch of magazines){
   await page.goto(links.store+'/magazine/'+watch.slug,{waitUntil:'networkidle'});
   for(const ar of [false,true]){await language(ar);assert.equal(await page.locator('.story-body>p').innerText(),editorial[watch.sku].story[Number(ar)]);await scan();report.magazines.push({model:watch.sku,width,locale:ar?'ar':'en',status:200})}
  }
  for(const path of ['/','/our-story','/delivery','/returns','/warranty','/terms','/contact']){
   await page.goto(links.store+path,{waitUntil:'networkidle'});for(const ar of [false,true]){await language(ar);await scan()}
  }
  await page.evaluate(()=>localStorage.setItem('dm.shop.v2',JSON.stringify({locale:'en',cart:[{productId:'timeme',variant:1,quantity:2}],wishlist:[],compare:['timeme:DM-001-02','sport-octagon:DM-026-01']})));
  await page.goto(links.store+'/compare',{waitUntil:'networkidle'});await scan();assert.ok(!/To confirm|Confirm with store|Material to confirm|Size to confirm/.test(await page.locator('body').innerText()));
  await page.goto(links.store+'/cart',{waitUntil:'networkidle'});await scan();assert.ok((await page.locator('.bag-line').innerText()).includes('DM-001-02'));
  await page.getByRole('link',{name:'Checkout',exact:true}).click();await page.waitForURL(links.store+'/checkout');await scan();assert.ok(await page.locator('.checkout-form').count());
  await page.screenshot({path:`${output}/screenshots/checkout-${width}.png`});
  assert.deepEqual(writes,[],'No orders or messages submitted');assert.deepEqual(errors,[]);
  report.browser.push({width,exactConfigurations:sampleSkus.length,locales:['en','ar'],checkout:'preview only; not submitted',status:'PASS'});
  await context.close();console.log(`PASS ${width}px bilingual products, filters, magazine, services and checkout preview`);
 }
 const page=await browser.newPage();await page.goto(links.review+'/?view=readiness',{waitUntil:'networkidle'});
 assert.equal(await page.locator('.readiness-card:visible').count(),172);await page.locator('#readiness-search').fill('DM-009-07-B');assert.equal(await page.locator('.readiness-card:visible').count(),1);
 await page.screenshot({path:output+'/screenshots/private-checklist.png'});
 report.status='PASS';report.newVerifiedPhotographs=0;report.technicalFactsOutstanding=1720;
 await writeFile(output+'/validation.json',JSON.stringify(report,null,2)+'\n');
 console.log('PASS public content cleanup validation. All 172 active routes and selected images preserved; 28 bilingual stories checked; no orders/messages submitted.');
}finally{await browser.close()}
