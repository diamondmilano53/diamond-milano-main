import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startNextTestServer} from './next-server.mjs';

const server=await startNextTestServer(),browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await context.newPage(),errors=[],results=[];
const output=new URL('../output/playwright/',import.meta.url);await mkdir(output,{recursive:true});
page.on('pageerror',error=>errors.push(error.message));
async function settled(){await page.locator('#panel[aria-busy=false]').waitFor()}
async function fits(label){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' overflows');}
async function menu(){
 await page.locator('#toggle-nav').tap();
 await page.waitForFunction(()=>Math.abs(document.querySelector('.admin-sidebar').getBoundingClientRect().left)<1);
 assert.equal(await page.locator('#main').evaluate(el=>el.inert),true);
 const box=await page.locator('.admin-sidebar').boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=await page.evaluate(()=>innerWidth)+1,'Drawer is clipped');
}
async function view(id){await menu();await page.locator('[data-tab="'+id+'"]').tap();await settled();if(id==='orders')await page.getByRole('searchbox',{name:'Search orders'}).waitFor();assert.equal(await page.locator('#main').evaluate(el=>el.inert),false);await fits(id);}
try{
 const catalogue=await(await fetch(server.api+'/api/storefront/catalogue')).json(),watch=catalogue.products[0];
 const order=await context.request.post(server.base+'/api/storefront/orders',{headers:{Origin:server.base},data:{details:{fullName:'Mobile Buyer',phone:'+96555557777',email:'mobile@example.invalid',country:'Kuwait',city:'Kuwait City',area:'Salmiya',block:'1',street:'Touch Street',building:'10',consent:true},requestKey:crypto.randomUUID(),items:[{productId:watch.id,variant:0,quantity:1}]}});assert.equal(order.status(),201);
 await page.goto(server.base+'/account');await page.locator('#account-email').fill('test-owner');await page.locator('#account-password').fill('Owner-test-password-2026!');await page.locator('.account-entry-card form').getByRole('button',{name:'Sign in',exact:true}).tap();await page.waitForURL(url=>url.pathname==='/admin/evolix');await settled();
 for(const [width,height] of [[320,740],[360,800],[390,844],[430,932],[768,1024],[844,390]]){
  await page.setViewportSize({width,height});await page.waitForFunction(()=>document.querySelector('.admin-sidebar').inert);
  await fits('Home at '+width);await menu();await page.keyboard.press('Escape');assert.equal(await page.locator('#toggle-nav').getAttribute('aria-expanded'),'false');assert.equal(await page.evaluate(()=>document.activeElement.id),'toggle-nav');
  for(const id of ['orders','customers','products','categories','content','banners','staff','settings'])await view(id);
  await view('customers');await page.getByRole('button',{name:'View details',exact:true}).tap();const dialog=page.locator('dialog');await dialog.waitFor();assert.ok((await dialog.innerText()).includes('Touch Street'));assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Customer modal overflows');await dialog.getByRole('button',{name:'Close',exact:true}).tap();
  await view('categories');await page.getByRole('button',{name:'Add category',exact:true}).tap();await page.locator('dialog').waitFor();assert.ok(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Category form overflows');assert.ok(Number.parseFloat(await page.getByLabel('English name',{exact:true}).evaluate(el=>getComputedStyle(el).fontSize))>=16);await page.locator('dialog').getByRole('button',{name:'Close',exact:true}).tap();
  for(const selector of ['#toggle-nav','#admin-refresh','#toggle-theme','#notifications']){const box=await page.locator(selector).boundingBox();assert.ok(box.width>=43&&box.height>=43,selector+' is too small at '+width)}
  await view('dashboard');await page.screenshot({path:fileURLToPath(new URL('admin-'+width+'x'+height+'.png',output)),animations:'disabled'});
  results.push({width,height,checks:'navigation, keyboard focus, customer details, tables, forms, settings and tap targets passed'});
 }
 await page.setViewportSize({width:390,height:844});await view('orders');await page.getByRole('searchbox',{name:'Search orders'}).fill('Mobile Buyer');await page.getByRole('button',{name:'View order',exact:true}).tap();await page.locator('details.order[open]').getByLabel('Private store note',{exact:true}).fill('Mobile touch test');await page.locator('details.order[open]').getByRole('button',{name:'Save status',exact:true}).tap();await page.getByText('Order updated.',{exact:true}).waitFor();
 await view('products');await page.getByRole('searchbox',{name:'Search products'}).fill(watch.name);await page.locator('.bulk-select').tap();assert.equal(await page.locator('.bulk-select input').isChecked(),true);await page.locator('.bulk-select').tap();assert.equal(await page.locator('.bulk-select input').isChecked(),false);await page.getByRole('button',{name:'Edit product',exact:true}).tap();assert.equal(await page.locator('#variant-select').count(),1);assert.ok((await page.locator('#product-editor').boundingBox()).y>=(await page.locator('.admin-topbar').boundingBox()).height,'Editor is covered by the sticky header');await page.locator('#variant-price').fill('25.750');await page.getByRole('button',{name:'Save product',exact:true}).tap();await page.getByText('Saved. The listing, colours, images and prices are updated.',{exact:true}).waitFor();await fits('Product editor');
 await view('listing-count');const target=watch.variants[1];
 await page.getByRole('searchbox',{name:'Search stock by colour'}).fill(target.sku);
 const stockRow=page.locator('#panel tbody tr').filter({has:page.getByRole('cell',{name:target.sku,exact:true})});
 await stockRow.getByRole('button',{name:'Edit stock'}).tap();
 assert.equal(await page.locator('#variant-sku').inputValue(),target.sku);await page.locator('#variant-stock').fill('6');
 await page.getByRole('button',{name:'Save product',exact:true}).tap();await page.getByText('Saved. The listing, colours, images and prices are updated.',{exact:true}).waitFor();
 await view('listing-count');assert.equal(await page.locator('#panel .panel').filter({has:page.getByRole('heading',{name:'Recorded stock units',exact:true})}).locator('.stat').innerText(),'6');
 await fits('Stock by colour');await page.emulateMedia({reducedMotion:'no-preference'});await menu();await page.screenshot({path:fileURLToPath(new URL('admin-mobile-drawer.png',output)),animations:'disabled'});await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);await writeFile(new URL('mobile-results.json',output),JSON.stringify({status:'passed',browser:'Chrome with touch emulation',results,orderEditing:true,colourPriceSaving:true},null,2));
 console.log('PASS: touch admin at 320, 360, 390, 430, 768 and landscape 844px; drawer, focus, forms, customer details, order edits and colour-price saves.');
}catch(error){await page.screenshot({path:fileURLToPath(new URL('mobile-failure.png',output)),fullPage:false});throw error}
finally{await browser.close();await server.stop()}
