import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {catalogue,filters} from './catalogue-rules.mjs';
const seed=JSON.parse(await readFile('web/src/data/products.json','utf8'));
const mediaCache=new Map();

const {store,testMode}=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(testMode && new URL(store).hostname==='127.0.0.1');
const output='output/gulf-redesign';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report=[];
try {
 for(const width of (process.env.STOREFRONT_WIDTHS?process.env.STOREFRONT_WIDTHS.split(',').map(Number):[320,390,768,1440])) for(const locale of ['en','ar']){
  const ar=locale==='ar', context=await browser.newContext({viewport:{width,height:width===390?844:950},reducedMotion:'reduce'});
  await context.addInitScript(lang=>{if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale:lang}))},locale);
  const page=await context.newPage(), errors=[],writes=[],mockedOrders=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/media/**',async route=>{const url=route.request().url();if(mediaCache.has(url))return route.fulfill(mediaCache.get(url));const response=await route.fetch();const saved={status:response.status(),headers:response.headers(),body:await response.body()};if(response.ok())mediaCache.set(url,saved);return route.fulfill(saved)});
  await context.route('**/api/storefront/orders',route=>{
    if(route.request().method()!=='POST')return route.continue();
    const payload=route.request().postDataJSON();mockedOrders.push(payload);
    const items=payload.items.map(line=>{const watch=seed.products.find(p=>p.id===line.productId),variant=watch.variants[line.variant];return {quantity:line.quantity,name:[catalogue.brandLabel(variant),catalogue.productTitle(watch,variant)].filter(Boolean).join(' · '),sku:variant.sku,finish:variant.dial,price:variant.price}});
    return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'PREVIEW-MOCK-ONLY',items})});
  });
  await context.route('https://wa.me/**',route=>{writes.push('WhatsApp');return route.abort()});
  const visible=async selector=>page.locator(selector).first().waitFor({state:'visible'});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+page.url()+' '+width+' '+locale);
  const visit=async path=>{await page.goto(store+path,{waitUntil:'networkidle'});await visible('html[lang="'+locale+'"]');await fits()};
  const shot=async name=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:output+'/'+name+'-'+width+'-'+locale+'.png'})};
  try{
   await visit('/');await shot('home');
   assert.equal(await page.locator('.service-strip>a').count(),4);
   await visible('.time-me-feature');
   assert.equal(await page.locator('.shopping-shortcut').count(),6);assert.equal(await page.locator('.collection-poster').count(),2);assert.equal(await page.locator('.featured-grid .product-card').count(),8);assert.equal(await page.locator('.price-band-section').count(),seed.products.some(p=>p.variants.some(v=>v.active!==false&&v.price!=null))?1:0);
   const columns=await page.locator('.featured-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);assert.equal(columns,width<=700?2:width<=1100?3:4);
   const campaign=await page.locator('.hero-art video').evaluate(async video=>{
    const poster=new Image();poster.src=video.poster;await poster.decode();
    return {src:video.currentSrc,portrait:matchMedia('(max-aspect-ratio: 1/1)').matches,loaded:poster.naturalWidth>0};
   });
   assert.ok(campaign.loaded);assert.ok(campaign.src.endsWith(campaign.portrait?'-mobile.mp4':'v6.mp4'));
   assert.equal(await page.locator('.home-hero h1').count(),1);assert.equal(await page.locator('.campaign-controls').count(),0);assert.equal(await page.locator('.country-picker-button').count(),0);
   assert.equal(await page.locator('.gulf-campaign').getAttribute('data-slide'),'film');assert.equal(await page.locator('.hero-shop-button').getAttribute('href'),'/collection');
   await page.evaluate(()=>document.activeElement?.blur());
   if(width===390||width===1440){const height=await page.evaluate(()=>document.body.scrollHeight);for(let y=0;y<height;y+=650){await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);await page.waitForTimeout(80)}await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:output+'/home-full-'+width+'-'+locale+'.png',fullPage:true});await page.locator('.brand-editorial').screenshot({path:output+'/editorial-'+width+'-'+locale+'.png'});await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))}
   for (const y of [620,240,0]){
    await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
    const header=await page.locator('.site-header').boundingBox();assert.equal(header.y,y===0?36:0);
    assert.equal(await page.locator('.site-header').evaluate(h=>getComputedStyle(h).backgroundColor),'rgb(255, 255, 255)');
   }
   if(width>1000){
    const men=page.locator('.primary-nav button').first();await men.focus();await page.keyboard.press('ArrowDown');
    await page.waitForFunction(()=>document.activeElement.closest('#mega-menu'));await page.keyboard.press('Escape');
    assert.ok(await men.evaluate(el=>document.activeElement===el));
   }else{
    const open=page.locator('.header-inner>.mobile-only');await open.click();await visible('.mobile-drawer[open]');
    await page.keyboard.press('Escape');assert.ok(await open.evaluate(el=>document.activeElement===el));
   }
   const openSearch=page.locator('.header-search-launch');await openSearch.click();
   await page.locator('#watch-search').fill('not-a-watch-999');assert.equal(await page.locator('.search-results a').count(),0);
   await page.locator('#watch-search').fill(ar?'تايم مي':'Time Me');await visible('.search-results a');assert.equal(await page.locator('.search-all-results').getAttribute('href'),'/collection?q='+encodeURIComponent(ar?'تايم مي':'Time Me').replace(/%20/g,'+'));
   await page.getByRole('button',{name:ar?'امسح البحث':'Clear search',exact:true}).click();assert.equal(await page.locator('#watch-search').inputValue(),'');await page.keyboard.press('Escape');assert.ok(await openSearch.evaluate(el=>document.activeElement===el));
   for(const [gender,count] of [['men',82],['women',90]]){
     await visit('/collection?gender='+gender);await visible('.collection-page[data-ready=true]');assert.equal(await page.locator('.collection-grid .product-card').count(),count);
   }
   await visit('/collection?brand=time-me');await page.locator('.layout-select select').selectOption('finish');assert.equal(await page.locator('.collection-grid .product-card').count(),16);
   await visit('/collection?brand=diamond-milano');await page.locator('.layout-select select').selectOption('finish');assert.equal(await page.locator('.collection-grid .product-card').count(),100);
   await visit('/collection');await visible('.collection-page[data-ready=true]');await shot('collection');
   const cards=page.locator('.collection-grid .product-card');
   const grouped=await cards.count();assert.ok(grouped<172&&grouped>28);await page.locator('.layout-select select').selectOption('finish');assert.equal(await cards.count(),172);
   await page.locator('.layout-select select').selectOption('design');
   const drawer=await page.locator('.filter-mobile-button').isVisible(), filters=page.locator(drawer?'.filter-dialog':'.desktop-filters');
   if(drawer){await page.locator('.filter-mobile-button').click();assert.equal(await page.evaluate(()=>getComputedStyle(document.body).overflow),'hidden');await shot('filters')}
   await filters.getByLabel(ar?'العلامة التجارية':'Brand',{exact:true}).selectOption('time-me');
   assert.equal(await filters.getByLabel(ar?'مقاس العلبة':'Case size',{exact:true}).count(),0);
   if(drawer){await page.locator('.filter-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);const action=await page.locator('.filter-dialog-content>.button').boundingBox();assert.ok(action.y+action.height<=page.viewportSize().height);await page.locator('.filter-dialog-content>.button').click()}
   await page.locator('.sort-select select').selectOption('name');
   await page.locator('.collection-search input').fill('DM-001-02');assert.equal(await cards.count(),1);assert.equal(await cards.first().getAttribute('data-sku'),'DM-001-02');
   await page.locator('.active-filters .text-link').click();assert.equal(await cards.count(),grouped);
   const card=cards.first();await card.locator('.card-swatches select').selectOption('1');
   assert.equal(await card.getAttribute('data-sku'),'DM-001-02');await card.locator('.product-card-copy').click();await visible('.product-page');assert.match(page.url(),/sku=DM-001-02/);
   await page.locator('.finish-options button').nth(2).click();await page.waitForURL('**/*sku=DM-001-03');await page.waitForLoadState('networkidle');
   assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-001-03');
   await page.locator('.product-thumbnails button').nth(1).click();assert.match(await page.locator('.product-main-photo img').getAttribute('src'),/69$/);
   await page.locator('.product-main-photo').click();await visible('.photo-viewer[open]');
   assert.equal(await page.locator('.viewer-frame img').evaluate(img=>getComputedStyle(img).objectFit),'contain');
   await page.locator('.viewer-scale').click();assert.ok(await page.locator('.viewer-frame').evaluate(el=>el.scrollWidth>el.clientWidth));
   await page.locator('.viewer-frame').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Escape');
   assert.ok(await page.locator('.product-main-photo').evaluate(el=>document.activeElement===el));
   await visit('/watches/gmt-master-ii?variant=1');assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-001-02');await shot('product');
   const selectedPrice=seed.products.flatMap(p=>p.variants).find(v=>v.sku==='DM-001-02').price;
   if(selectedPrice==null)assert.match(await page.getByTestId('price-inquiry').getAttribute('href'),/DM-001-02/);
   else assert.equal(await page.getByTestId('price-inquiry').count(),0);
   await page.locator('.product-secondary-actions button').first().click();await page.locator('.product-secondary-actions button').nth(1).click();
   await page.locator('#watch-quantity').fill('2');await page.locator('.primary-purchase').scrollIntoViewIfNeeded();
   if(width<=1000){await page.locator('.sticky-purchase').waitFor({state:'hidden'});await page.locator('.product-story').scrollIntoViewIfNeeded();await visible('.sticky-purchase');assert.ok(await page.locator('.mobile-store-dock').isHidden());await page.locator('.sticky-purchase button').click();}
   else await page.locator('.primary-purchase').click();
   await visit('/wishlist');assert.equal(await page.locator('.product-card').getAttribute('data-sku'),'DM-001-02');await visit('/compare');assert.equal(await page.locator('.compare-remove').count(),1);await page.locator('.compare-remove').click();
   await visit('/cart');assert.equal(await page.locator('.cart-quantity input').inputValue(),'2');await page.locator('.cart-quantity input').fill('3');await page.locator('h1').click();await shot('bag');
   await page.locator('.bag-summary a[href="/checkout"]').click();await visible('.checkout-form');await fits();assert.equal(await page.locator('.checkout-group').count(),3);assert.equal(await page.locator('.checkout-footer nav a').count(),4);
   assert.match(await page.locator('.checkout-item').innerText(),/DM-001-02/);assert.match(await page.locator('.checkout-item').innerText(),/3/);
   for(const [field,value] of Object.entries({fullName:'Preview Shopper',phone:'+96555550000',country:'Kuwait',city:'Preview City',area:'Preview Area',block:'1',street:'Test Street',building:'1'}))await page.locator('#checkout-'+field).fill(value);
   await page.locator('#checkout-giftMessage').fill('A special moment for you');await page.locator('input[name=consent]').check();await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await shot('checkout');
   await page.locator('.checkout-form button[type=submit]').click();await visible('.order-message');assert.equal(mockedOrders.length,1);
   assert.equal(mockedOrders[0].items[0].quantity,3);assert.ok(mockedOrders[0].details.notes.includes('A special moment for you'));assert.ok(!('giftMessage' in mockedOrders[0].details));const selected=seed.products.find(p=>p.id===mockedOrders[0].items[0].productId).variants[mockedOrders[0].items[0].variant];assert.equal(selected.sku,'DM-001-02');
   const message=await page.locator('.order-message').inputValue();assert.ok(message.includes('DM-001-02')&&message.includes('3 ×')&&message.includes(ar?selected.dial[1]:selected.dial[0])&&message.includes('Preview Shopper')&&message.includes('A special moment for you'));
   const handoff=new URL(await page.locator('#checkout-whatsapp').getAttribute('href'));assert.equal(handoff.hostname,'wa.me');assert.equal(handoff.searchParams.get('text'),message);
   await shot('whatsapp-review');
   await visit('/cart');await page.locator('.remove-line').click();await visible('.empty-state');assert.equal(await page.locator('.bag-line').count(),0);
   await visit('/magazine');await page.locator('.magazine-card').first().click();await visible('.magazine-story');await fits();
   await visit('/our-story');await visit('/delivery');await visit('/returns');await visit('/warranty');await visit('/contact');
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);report.push({width,locale,groupedCards:grouped,finishes:172,errors,writes,mockedCheckoutRequests:mockedOrders.length});
   console.log('PASS',width,locale,grouped,'grouped cards, 172 individual finishes');
  }catch(error){await shot('failure');console.error('Failed at',width,locale,page.url());throw error}finally{await context.close()}
 }
 await writeFile(output+'/checks.json',JSON.stringify(report,null,2));
}finally{await browser.close()}
