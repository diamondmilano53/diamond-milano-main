import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const {store,testMode}=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));assert.ok(testMode&&new URL(store).hostname==='127.0.0.1');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[];
try{
 for(const width of (process.env.GULF_LAYOUT_WIDTHS?process.env.GULF_LAYOUT_WIDTHS.split(',').map(Number):[320,768,900]))for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(locale=>{if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage();let posts=0;
  await context.route('**/api/storefront/orders',route=>{if(route.request().method()==='POST'){posts++;return route.abort()}return route.continue()});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width+' '+locale+' '+page.url());
  await page.goto(store,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();await fits();
  assert.equal(await page.locator('.campaign-controls,.hero-art video[controls]').count(),0);
  assert.equal(await page.locator('.gulf-campaign[data-slide="film"] video[loop]').count(),1);
  const title=await page.locator('.gulf-campaign h1').boundingBox(),copy=await page.locator('.gulf-campaign .hero-copy').boundingBox();assert.ok(title.width<=copy.width,'Static hero headline fits');
  await page.locator('.gulf-campaign').screenshot({path:'output/gulf-redesign/campaign-'+width+'-'+locale+'.png',style:'.site-header,.mobile-store-dock,.gulf-whatsapp{visibility:hidden!important}'});
  if(width<=768){
   await page.goto(store+'/collection?gender=women',{waitUntil:'networkidle'});await fits();
   await page.goto(store+'/watches/time-me-sport-watch?sku=DM-001-02',{waitUntil:'networkidle'});await fits();
   await page.locator('.primary-purchase').click();
   await page.goto(store+'/cart',{waitUntil:'networkidle'});await fits();
   await page.goto(store+'/checkout',{waitUntil:'networkidle'});await fits();
   for(const [field,value] of Object.entries({fullName:'Preview Only',phone:'+96555550000',country:'Kuwait',city:'Preview City',area:'Preview Area',block:'1',street:'Preview Street',building:'1'}))await page.locator('#checkout-'+field).fill(value);
   await page.locator('#checkout-notes').fill('N'.repeat(200));await page.locator('#checkout-giftMessage').fill('G'.repeat(150));await page.locator('input[name=consent]').check();
   await page.locator('.checkout-form button[type=submit]').click();await page.locator('#checkout-notes-error').filter({hasText:'300'}).waitFor();assert.equal(posts,0,'Oversized combined notes never submit');
  }
  report.push({width,locale,noOverflow:true,staticHero:true,unintendedPosts:posts});await context.close();
 }
 await writeFile('output/gulf-redesign/narrow-layouts.json',JSON.stringify(report,null,2));console.log('PASS: narrow layouts and the static campaign headline, plus narrow collection/product/bag/checkout and gift-message limit in both languages.');
}finally{await browser.close()}
