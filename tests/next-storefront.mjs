// QA: catalogue/category regression; navigation; filters; SKU-bound A+; zoom;
// bag/wishlist/compare persistence; real checkout; WhatsApp; account; owner edits;
// uploads; responsive/Arabic fit. Edge cases: no results and fifth comparison.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startNextTestServer} from './next-server.mjs';
import {checkAdminRoles} from './admin-role-checks.mjs';
const existing=process.env.NEXT_EXISTING_PREVIEW?JSON.parse(await readFile(process.env.NEXT_EXISTING_PREVIEW,'utf8')):null;
if(existing&&(!existing.testMode||new URL(existing.store).hostname!=='127.0.0.1'||new URL(existing.api).hostname!=='127.0.0.1'))throw Error('Only an isolated loopback test preview may be reused.');
const server=existing?{base:existing.store,api:existing.api,stop:async()=>{}}:await startNextTestServer();
const browser=await chromium.launch({headless:!process.env.HEADED,executablePath:process.env.BROWSER_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const visit=async path=>{await page.goto(server.base+path,{waitUntil:'networkidle'});await page.locator(path==='/admin'?'#workspace, .site-header':'.site-header').first().waitFor({state:'visible'})};
const output=new URL('../output/next-qa/',import.meta.url);await mkdir(output,{recursive:true});
const screenshot=name=>page.screenshot({path:fileURLToPath(new URL(name+'.png',output)),fullPage:false});
const approved=JSON.parse(await readFile(new URL('fixtures/approved-sku-roster.json',import.meta.url),'utf8'));
const source=JSON.parse(await readFile(new URL('../web/src/data/products.json',import.meta.url),'utf8'));
try{
 const catalogue=await (await fetch(server.api+'/api/storefront/catalogue')).json();
 assert.equal(catalogue.products.length,28);
 const entries=approved.filter(row=>row.active).map(row=>({...row,movement:row.modelId==='sport-octagon'?'Quartz':null}));
 if(!process.env.SKIP_CATALOGUE_MATRIX)await (await import('./shopper-flow-checks.mjs')).checkShopperFlow({page,server,approved});
 const cardSkus=async()=>{await page.locator('.collection-page[data-ready=true]').waitFor();await page.locator('.layout-select select').selectOption('finish');return page.locator('.collection-grid .product-card').evaluateAll(cards=>cards.map(c=>c.dataset.sku).sort())};
 for(const gender of ['men','women']){
  await visit('/collection?gender='+gender);
  assert.deepEqual(await cardSkus(),entries.filter(row=>row.gender===gender).map(row=>row.sku).sort());
 }
 const womenDate=catalogue.products.find(p=>p.id==='juste').variants.find(v=>v.gender==='women'&&v.active);
 await page.locator('.collection-grid [data-sku="'+womenDate.sku+'"] .product-card-copy').click();await page.locator('.product-page').waitFor();
 assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),womenDate.sku);
 assert.equal(await page.locator('.watch-editorial-photo img[src*="model-juste"]').count(),0);
 assert.equal(await page.locator('.finish-options button').count(),entries.filter(row=>row.sku.startsWith('DM-002-')&&row.gender==='women').length);
 await visit('/collection?gender=women');
 await screenshot('women-corrected');
 await visit('/');
 for (const selector of ['.site-header .brand','.primary-nav','.header-tools']) {
  assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 }
 await page.getByRole('button',{name:'Men',exact:true}).click();assert.equal(await page.locator('#mega-menu').count(),1);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#mega-menu').count(),0);
 await page.getByRole('button',{name:'Search watches',exact:true}).click();await page.locator('#watch-search').fill('Sweet Alhambra');
 await page.locator('.search-dialog').getByRole('link').filter({hasText:'Sweet Alhambra'}).first().click();await page.locator('.product-page').waitFor();
 await visit('/collection');assert.deepEqual(await cardSkus(),entries.map(v=>v.sku).sort());
 await page.getByLabel('Image view',{exact:true}).selectOption('wrist');const hoverPhoto=page.locator('.card-original-photo').first();await page.mouse.move(0,0);assert.equal(await hoverPhoto.evaluate(el=>getComputedStyle(el).opacity),'0');await hoverPhoto.locator('xpath=../..').hover();assert.equal(await hoverPhoto.evaluate(el=>getComputedStyle(el).opacity),'1');await screenshot('card-hover');await page.mouse.move(0,0);assert.equal(await hoverPhoto.evaluate(el=>getComputedStyle(el).opacity),'0');
 await page.locator('.desktop-filters').getByLabel('Movement',{exact:true}).selectOption('Quartz');assert.deepEqual(await cardSkus(),entries.filter(v=>v.movement==='Quartz').map(v=>v.sku).sort());
 await page.locator('.desktop-filters').getByRole('button',{name:'Reset all'}).click();
 await page.getByRole('searchbox',{name:'Search the collection',exact:true}).fill('does-not-exist');assert.equal(await page.locator('.product-card').count(),0);
 await page.getByRole('button',{name:'Explore all watches',exact:true}).click();assert.equal((await cardSkus()).length,entries.length);
 await page.locator('.desktop-filters').getByLabel('Dial colour',{exact:true}).selectOption('Pink');
 assert.ok(await page.locator('.product-card').count()>0);assert.match(await page.locator('.product-card-image a').first().getAttribute('href'),/sku=/);
 await visit('/watches/sweet-alhambra?variant=1');
 const flower=catalogue.products.find(p=>p.id==='fleur'),sku=flower.variants[1].sku;
 assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sku);assert.equal(await page.locator('.finish-aplus').getAttribute('data-sku'),sku);
 assert.equal(await page.locator('[data-detail-role=dial]').getAttribute('data-photo'),flower.variants[1].images[0]);
 await page.getByRole('button',{name:'Zoom photograph of Sweet Alhambra'}).click();assert.ok(await page.getByRole('dialog',{name:'Watch photograph zoom'}).isVisible());await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Save to wishlist',exact:true}).click();await page.getByRole('button',{name:'Add to Bag',exact:true}).click();
 await visit('/cart');assert.equal(await page.locator('.bag-line').count(),1);assert.ok((await page.locator('.bag-lines').textContent()).includes(sku));
 await page.getByRole('spinbutton',{name:'Quantity for Sweet Alhambra'}).fill('2');await page.getByRole('heading',{name:'Your Bag'}).click();await page.reload();assert.equal(await page.getByRole('spinbutton',{name:'Quantity for Sweet Alhambra'}).inputValue(),'2');
 await visit('/wishlist');assert.equal(await page.locator('.product-card').count(),1);assert.equal(await page.locator('.product-card').getAttribute('data-sku'),sku);
 await visit('/collection');for(let i=0;i<5;i++)await page.locator('.product-card .compare-button').nth(i).click();
 assert.equal(await page.locator('.compare-preview button').count(),4);
 await visit('/compare');assert.equal(await page.locator('.compare-remove').count(),4);await page.locator('.compare-remove').first().click();assert.equal(await page.locator('.compare-remove').count(),3);
 await visit('/account');assert.ok(await page.locator('.account-visual img').getAttribute('src'));await screenshot('shared-signin-desktop');await page.getByRole('button',{name:'Create account',exact:true}).click();
 await page.getByLabel('Email',{exact:true}).fill('browser@example.invalid');await page.getByLabel('Password',{exact:true}).fill('x');await page.locator('.account-entry-card form').getByRole('button',{name:'Create account',exact:true}).click();await page.getByLabel('Full name',{exact:true}).waitFor();
 for(const [key,value] of Object.entries({name:'Isolated Buyer',phone:'+96599999999',region:'Test City',area:'Test Area',block:'1',street:'Test Street',building:'10'}))await page.locator('#profile-'+key).fill(value);await page.getByRole('button',{name:'Save details',exact:true}).click();await page.getByText('Your details are saved.',{exact:true}).waitFor();
 const details={fullName:'Isolated Buyer',phone:'+96599999999',city:'Test City',area:'Test Area',block:'1',street:'Test Street',building:'10',email:'browser@example.invalid'};
 const fillCheckout=async()=>{for(const [key,value] of Object.entries(details))await page.locator('.checkout-form [name='+key+']').fill(value);await page.locator('.checkout-form [name=consent]').check()};
 let realRequests=0;page.on('request',request=>{if(request.method()==='POST'&&request.url().endsWith('/api/storefront/orders'))realRequests++});
 await visit('/checkout?mode=demo');await page.waitForFunction(()=>document.querySelector('#checkout-fullName')?.value==='Isolated Buyer');assert.ok(!/\bdemo\b/i.test(await page.locator('body').innerText()));assert.equal(await page.locator('.checkout-mode').count(),0);
 await fillCheckout();await page.getByRole('button',{name:'Save order request',exact:true}).click();await page.getByRole('heading',{name:'Continue on WhatsApp',exact:true}).waitFor();assert.equal(realRequests,1);
 assert.ok(!(await page.evaluate(()=>localStorage.getItem('dm.shop.v2'))).includes('Isolated Buyer'));
 const message=await page.getByRole('textbox',{name:'Your WhatsApp order message'}).inputValue();assert.ok(message.includes(sku)&&message.includes('Test Street')&&message.includes('Payment is pending.'));
 assert.match(await page.locator('#checkout-whatsapp').getAttribute('href'),/^https:\/\/wa.me\/96595536453\?text=/);
 await visit('/account');assert.equal(await page.locator('.account-order').count(),1);assert.ok((await page.locator('.account-order').textContent()).includes('Price to confirm'));
 await page.getByRole('button',{name:/^Sign out/}).click();await page.locator('.auth-tabs').getByRole('button',{name:'Sign in',exact:true}).waitFor();
 console.log('PASS: catalogue, hover, filters, cart, wishlist, compare and actual WhatsApp order/account checks.');
 await visit('/admin');await page.locator('#account-email').fill('test-owner');await page.locator('#account-password').fill('Owner-test-password-2026!');await page.locator('.account-entry-card form').getByRole('button',{name:'Sign in',exact:true}).click();await page.locator('[data-tab=orders]').click();await page.getByRole('searchbox',{name:'Search orders'}).waitFor();await page.getByRole('button',{name:'View order',exact:true}).click();await page.locator('details.order[open]').waitFor();await page.locator('[data-tab=products]').click();await page.locator('.product-row').first().waitFor();
 assert.equal(await page.locator('.product-row').count(),28);
 await page.getByRole('searchbox',{name:'Search products'}).fill('Sweet Alhambra');await page.getByRole('button',{name:'Edit product',exact:true}).click();
 await page.locator('#variant-select').selectOption('1');await page.locator('#variant-price').fill('19.750');await page.getByRole('button',{name:'Save product',exact:true}).click();await page.getByText('Saved. The listing, colours, images and prices are updated.',{exact:true}).waitFor();
 await screenshot('owner-products');await visit('/watches/sweet-alhambra?variant=1');assert.equal(await page.locator('.product-price').textContent(),'KWD 19.750');
 await visit('/admin');await page.locator('[data-tab=products]').click();await page.getByRole('searchbox',{name:'Search products'}).fill('Sweet Alhambra');await page.getByRole('button',{name:'Edit product',exact:true}).click();await page.locator('#product-published').uncheck();await page.getByRole('button',{name:'Save product',exact:true}).click();await page.getByText('Saved. The listing, colours, images and prices are updated.',{exact:true}).waitFor();
 await visit('/collection?q=Sweet%20Alhambra');assert.equal(await page.locator('.product-card').count(),0);
 await visit('/admin');await page.locator('[data-tab=customers]').click();await page.getByRole('button',{name:'View details',exact:true}).first().waitFor();assert.ok((await page.locator('#panel').innerText()).includes('Isolated Buyer'));await screenshot('control-customers');
 for(const view of ['dashboard','listing-count','categories','brands','discounts','content','banners','returns','markets','page-visits','analytics','online-store','integrations','translations','settings']){await page.locator('[data-tab="'+view+'"]').click();await page.locator('#panel[aria-busy=false]').waitFor();assert.ok(!/Permission denied|Unable to load|could not be completed/.test(await page.locator('#panel').innerText()),view+' failed');}
 await page.locator('#admin-search').click();await page.getByRole('searchbox',{name:'Search admin'}).fill('Datejust');await page.getByRole('button',{name:/Datejust · DM-/}).click();await page.locator('#variant-select').waitFor();
 await page.locator('[data-tab=dashboard]').click();await screenshot('reference-dashboard');
 await checkAdminRoles({page,visit,screenshot});
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});for(const path of ['/','/collection?gender=women','/watches/crash','/cart','/magazine','/contact']){await visit(path);assert.ok(!/\bdemo\b|AI-created|illustrative/i.test(await page.locator('body').innerText()),'Unexpected public label: '+path);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflows at '+width)}if(width===390){await screenshot('contact-mobile');await page.getByRole('button',{name:'العربية',exact:true}).click();assert.equal(await page.locator('html').getAttribute('dir'),'rtl');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await screenshot('arabic-mobile');await page.getByRole('button',{name:'EN',exact:true}).click();await visit('/');assert.ok((await page.locator('.hero-shop-button').boundingBox()).y<(await page.locator('.mobile-store-dock').boundingBox()).y);assert.equal(await page.getByRole('link',{name:/3D (Showroom|Studio)/}).count(),0);await screenshot('home-mobile');await page.getByRole('button',{name:'Open menu',exact:true}).click();assert.ok(await page.getByRole('dialog',{name:'Main menu'}).isVisible());await page.keyboard.press('Escape')}}
 await page.setViewportSize({width:1440,height:1000});await visit('/');assert.ok((await page.locator('.hero-photo').getAttribute('src')).includes('hero-studio-v2'));assert.ok((await page.locator('.hero-copy h1').evaluate(el=>getComputedStyle(el).fontFamily)).includes('Milano Editorial'));await screenshot('home-desktop');
 assert.equal(await page.getByRole('button',{name:'Replay logo reveal'}).count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: every listed SKU, correct gender and colour galleries, shopping, WhatsApp checkout, owner edits and responsive Arabic layouts.');
}catch(error){await screenshot('failure');throw error}finally{await browser.close();await server.stop()}
