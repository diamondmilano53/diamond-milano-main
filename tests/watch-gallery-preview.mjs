import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const host=process.argv[2]||'http://127.0.0.1:54958';
const catalog=await (await fetch(host+'/api/storefront/catalogue')).json();
const all=catalog.products.filter(w=>w.published!==false).flatMap(w=>w.variants.filter(v=>v.active!==false).map(v=>({w,v})));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
mkdirSync('output/watch-gallery',{recursive:true});
try {
  for(const width of [1440,390])for(const ar of [false,true]){
    const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce',extraHTTPHeaders:{DNT:'1'}});
    await context.addInitScript(locale=>localStorage.setItem('dm.shop.v2',JSON.stringify({locale,cart:[],wishlist:[],compare:[]})),ar?'ar':'en');
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(host+'/gallery',{waitUntil:'networkidle'});
    await page.waitForFunction(isAr=>document.documentElement.dir===(isAr?'rtl':'ltr'),ar);
    const tiles=page.locator('.watch-gallery-tile');
    assert.equal(await tiles.count(),all.length);
    assert.equal(await page.locator('.watch-gallery-filters,.watch-gallery-count,.watch-gallery-tile figcaption').count(),0);
    const first=tiles.first(),sku=await first.getAttribute('data-sku'),row=all.find(({v})=>v.sku===sku);
    assert.equal(await first.locator('img').getAttribute('src'),catalog.images[row.v.images[0]]);
    const trigger=first.getByRole('button');
    await trigger.click();
    const box=page.locator('.watch-gallery-dialog');
    await box.waitFor({state:'visible'});
    const path=(ar?'/ar':'')+'/watches/'+(row.w.id==='timeme'?'time-me-sport-watch':row.w.slug)+'?sku='+sku;
    assert.equal(await box.locator('a').getAttribute('href'),path);
    assert((await box.locator('figcaption').innerText()).includes(row.v.dial[Number(ar)]));
    assert.equal(await box.locator('bdi').innerText(),row.v.price==null?(ar?'السعر عند الطلب':'Price on request'):'KWD '+Number(row.v.price).toFixed(3));
    const photo=await box.locator('img').getAttribute('src');
    await box.getByRole('button',{name:ar?'الصورة التالية':'Next photograph'}).click();
    assert.notEqual(await box.locator('img').getAttribute('src'),photo);
    await page.keyboard.press(ar?'ArrowRight':'ArrowLeft');
    assert.equal(await box.locator('img').getAttribute('src'),photo);
    await page.screenshot({path:'output/watch-gallery/lightbox-'+width+'-'+(ar?'ar':'en')+'.png'});
    await page.keyboard.press('Escape');
    await box.waitFor({state:'hidden'});
    assert(await trigger.evaluate(el=>el===document.activeElement));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.screenshot({path:'output/watch-gallery/gallery-'+width+'-'+(ar?'ar':'en')+'.png'});
    assert.deepEqual(errors,[]);
    console.log(width,ar?'Arabic':'English','exact photo, art grid, price, product link, keyboard and close passed');
    await context.close();
  }
}finally{await browser.close()}
