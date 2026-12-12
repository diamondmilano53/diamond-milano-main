import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const base = process.argv[2] || 'http://127.0.0.1:54958';
const catalogue = await (await fetch(base + '/api/storefront/catalogue')).json();
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined) });
mkdirSync('output/watch-picker-loader', { recursive: true });
try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: width===390?'reduce':'no-preference' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/collection', {waitUntil:'domcontentloaded', timeout:90000});
    await page.locator('.collection-page[data-ready=true]').waitFor();
    const dialog = page.locator('#watch-search-dialog');
    const open = () => page.locator('[aria-controls="watch-search-dialog"]').first().click();
    const close = () => dialog.locator('.dialog-heading button').click();
    const loader = dialog.locator('.watch-picker-loader');
    let pending, requests=0;
    await page.route('**/api/storefront/catalogue', async route => {
      requests++;
      await new Promise(resolve => { pending=resolve; }).then(async status => {
        try { await route.fulfill({ status, json:status===200?catalogue:{error:'test'} }); }
        catch(e) { if(!route.request().failure())throw e; }
      });
    });
    await open();
    await loader.waitFor();
    assert.equal(await dialog.locator('.search-results').getAttribute('aria-busy'),'true');
    await dialog.locator('#watch-search').fill('blue');
    const animation = await loader.evaluate(element=>({
      moving:element.getAnimations({subtree:true}).map(a=>a.effect.target.getAttribute('class')),
      rotor:element.querySelector('.watch-picker-rotor').getBoundingClientRect().width,
    }));
    assert.deepEqual(animation.moving,width===390?[]:['watch-picker-rotor']);
    assert(animation.rotor>0);
    await page.screenshot({path:'output/watch-picker-loader/drawer-'+width+'.png'});
    await close();
    await dialog.waitFor({state:'hidden'});
    const releaseCancelled=pending;
    await open();
    await loader.waitFor();
    releaseCancelled(200);
    assert.equal(await loader.count(),1);
    pending(503);
    await dialog.locator('.watch-picker-error').waitFor();
    assert.equal(await loader.count(),0);
    await dialog.getByRole('button',{name:'Try again'}).click();
    await loader.waitFor();
    pending(200);
    await loader.waitFor({state:'detached'});
    assert.equal(await dialog.locator('.search-results').getAttribute('aria-busy'),'false');
    assert.equal(await dialog.locator('#watch-search').inputValue(),'blue');
    assert(await dialog.locator('.search-results a').count()>0);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    const before=requests;
    await page.evaluate(()=>{
      window.loaderAdded=false;
      new MutationObserver(list=>{for(const record of list)for(const node of record.addedNodes)if(node.nodeType===1&&node.matches('.watch-picker-loader'))window.loaderAdded=true}).observe(document.querySelector('#watch-search-dialog'),{childList:true,subtree:true});
    });
    await open();
    await page.waitForTimeout(180);
    assert.equal(requests,before);
    assert.equal(await page.evaluate(()=>window.loaderAdded),false);
    await close();
    assert.deepEqual(errors,[]);
    console.log(width,'passed slow load, close/reopen, stale response, error/retry, cached response and motion preference');
    await page.close();
  }
  const quick=await browser.newPage();
  await quick.goto(base+'/collection',{waitUntil:'domcontentloaded', timeout:90000});
  await quick.locator('.collection-page[data-ready=true]').waitFor();
  const watch=catalogue.products.find(p=>p.published!==false && p.variants.some(v=>v.active!==false));
  const variant=watch.variants.find(v=>v.active!==false);
  const fastCatalogue={...catalogue,products:[{...watch,variants:[variant]}],images:{[variant.images[0]]:catalogue.images[variant.images[0]]},details:{}};
  // Deliver this fixture within the page so browser-driver latency cannot turn it into a slow response.
  await quick.evaluate(data=>{
    const original=window.fetch.bind(window);
    window.fetch=(input,init)=>input==='/api/storefront/catalogue'
      ? Promise.resolve(Response.json(data))
      : original(input,init);
  },fastCatalogue);
  await quick.evaluate(()=>{
    window.loaderAdded=false;
    new MutationObserver(items=>{for(const item of items)for(const node of item.addedNodes)if(node.nodeType===1&&node.matches('.watch-picker-loader'))window.loaderAdded=true}).observe(document.querySelector('#watch-search-dialog'),{childList:true,subtree:true});
  });
  await quick.locator('[aria-controls="watch-search-dialog"]').first().click();
  await quick.waitForFunction(()=>document.querySelectorAll('#watch-search-dialog .search-results a').length===1 && document.querySelector('.search-results').getAttribute('aria-busy')==='false');
  await quick.waitForTimeout(150);
  assert.equal(await quick.evaluate(()=>window.loaderAdded),false);
  console.log('A fast uncached response updated the actual results without flashing the loader.');
  await quick.close();
} finally { await browser.close(); }
