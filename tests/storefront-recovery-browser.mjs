import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {storefrontRecoveryResponse as sourceRecovery} from '../web/storefront-recovery.mjs';
let storefrontRecoveryResponse=sourceRecovery;
if(process.env.RECOVERY_MINIFY==='true'){
 const {build}=await import('../web/node_modules/esbuild/lib/main.js');
 const result=await build({entryPoints:['web/storefront-recovery.mjs'],bundle:true,write:false,format:'esm',minify:true,target:'es2022'});
 ({storefrontRecoveryResponse}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64')));
}
const {base}=JSON.parse(await readFile('var/loading-preview.json','utf8'));
assert.equal(new URL(base).hostname,'127.0.0.1');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={preview:base,bundledAndMinified:process.env.RECOVERY_MINIFY==='true',coldStart:'Simulated with intercepted failures; production was not suspended.',checks:[]};
async function recovery(route){const response=storefrontRecoveryResponse(new Request(route.request().url()));await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})}
try{
 for(const [locale,width,sku]of [['en',1440,'DM-002-01'],['ar',390,'DM-002-04']]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),page=await context.newPage();
  const path=(locale==='ar'?'/ar':'')+'/watches/justdate?sku='+sku,url=base+path;let documents=0,polls=0,writes=0;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET'&&r.method()!=='HEAD')writes++});
  await page.route(url,route=>route.request().isNavigationRequest()&&++documents===1?recovery(route):route.continue());
  await page.route(base+'/api/storefront/catalogue',route=>++polls<=2?route.fulfill({status:503,body:'Backend starting'}):route.continue());
  const first=await page.goto(url);assert.equal(first.status(),503);
  await page.locator('.dm-connect').waitFor();assert.equal(await page.locator('html').getAttribute('dir'),locale==='ar'?'rtl':'ltr');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.equal(await page.locator('.dm-connect-progress span').evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.screenshot({path:'output/playwright/reconnect-'+locale+'.png'});
  await page.locator('.product-page').waitFor({timeout:60000});assert.equal(page.url(),url);assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sku);
  assert.equal((await page.locator('.product-price').textContent()).trim(),locale==='ar'?'KWD 12.000':'KWD 10.000');assert.ok(polls>=3);assert.equal(writes,0);assert.deepEqual(errors,[]);
  report.checks.push({test:'Transient failure automatically returns to exact URL, SKU and live fixture price',locale,width,documents,polls,writes,passed:true});await context.close();
 }
 {
  const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();
  await page.clock.install();await page.route(base+'/',recovery);await page.route(base+'/api/storefront/catalogue',route=>route.fulfill({status:503,body:'Still unavailable'}));
  await page.goto(base+'/');await page.waitForFunction(()=>document.documentElement.classList.contains('dm-reconnecting'));await page.clock.fastForward(90001);
  await page.waitForFunction(()=>!document.documentElement.classList.contains('dm-reconnecting'));
  assert.match(await page.locator('#dm-reconnect-status').textContent(),/couldn’t connect/);assert.ok(await page.getByRole('button',{name:'Try again',exact:true}).isVisible());
  report.checks.push({test:'Persistent outage stops automatic retries after the bounded window, with manual retry and contact available',passed:true});await context.close();
 }
 {
  const context=await browser.newContext(),page=await context.newPage();let polls=0,documents=0;
  await page.addInitScript(()=>sessionStorage.setItem('dm.store-reconnect.v1',JSON.stringify({started:Date.now(),reloads:2})));
  await page.route(base+'/',route=>++documents===1?recovery(route):route.continue());
  await page.route(base+'/api/storefront/catalogue',route=>{polls++;return route.continue()});
  await page.goto(base+'/');await page.waitForFunction(()=>document.getElementById('dm-reconnect-status')?.textContent.includes('couldn’t connect'));
  assert.equal(polls,0);await page.getByRole('button',{name:'Try again',exact:true}).click();await page.locator('.home-hero').waitFor({timeout:60000});
  report.checks.push({test:'Repeated render failure cannot create an automatic reload loop; manual retry remains usable',passed:true});await context.close();
 }
 report.passed=true;
}finally{await browser.close();await writeFile('var/storefront-recovery-browser.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
