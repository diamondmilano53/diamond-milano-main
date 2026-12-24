import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const config=JSON.parse(await readFile('var/edge-preview.json','utf8')),seed=JSON.parse(await readFile('var/edge-preview-seed.json','utf8'));
assert.equal(config.testMode,true);assert.equal(new URL(config.base).hostname,'127.0.0.1');
const {base,fixture}=config,report={base,backend:config.backend,backendRunning:false,checks:[]};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
async function publish(body){const r=await fetch(base+'/__catalogue/publish',{method:'PUT',headers:{Authorization:'Bearer local-fictional-publish-secret-only','Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200)}
try{
 const response=await fetch(base+'/api/storefront/catalogue');assert.equal(response.headers.get('X-Catalogue-Source'),'published');const currentRevision=Number(response.headers.get('X-Catalogue-Revision'));assert.deepEqual(await response.json(),seed.catalogue);
 assert.match((await fetch(base+'/api/storefront/catalogue.js')).headers.get('Content-Type'),/javascript/);
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>sessionStorage.setItem('dm.brand-reveal.v1','seen'));
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());if(!['127.0.0.1','localhost'].includes(u.hostname))return route.abort();
  if(/^\/(?:media|catalogue|editorial)\//.test(u.pathname)||['/hero.jpg','/hero-studio-v2.webp'].includes(u.pathname))return route.fulfill({response:await route.fetch({url:fixture+u.pathname+u.search})});
  return route.continue();
 });
 for(const path of ['/','/collection','/gallery','/watches/justdate?sku=DM-002-01','/ar/watches/justdate?sku=DM-002-04','/watches/tonneau-sport?sku=DM-009-05']){
  await page.setViewportSize({width:path.startsWith('/ar')?390:1440,height:900});
  const r=await page.goto(base+path);assert.equal(r.status(),200);assert.equal(await page.locator('.dm-connect').count(),0);assert.ok(await page.locator('.site-header').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if(path.includes('sku=')){const sku=new URL(base+path).searchParams.get('sku'),variant=seed.catalogue.products.flatMap(p=>p.variants).find(v=>v.sku===sku);assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),sku);assert.equal((await page.locator('.product-price').textContent()).trim(),'KWD '+Number(variant.price).toFixed(3));await page.waitForFunction(()=>{const i=document.querySelector('.product-main-photo img');return i?.complete&&i.naturalWidth>0})}
  report.checks.push({test:'Complete storefront with backend unreachable',path,status:r.status(),passed:true});
 }
 for(const [width,height]of [[1920,1080],[1440,900],[1024,768]]){
  await page.setViewportSize({width,height});await page.goto(base+'/');await page.waitForFunction(()=>document.documentElement.dataset.scrollEngine==='gsap');await page.waitForTimeout(700);
  const section=page.locator('#signature-in-motion'),position=await section.evaluate(e=>({top:e.getBoundingClientRect().top+scrollY,height:e.offsetHeight,stage:e.querySelector('.scroll-watch-stage').offsetHeight}));
  for(const fraction of [.25,.8,1,1.1]){
   await page.evaluate(y=>window.scrollTo(0,y),position.top+(position.height-position.stage)*fraction-160);await page.waitForTimeout(1200);
   const bounds=await section.evaluate(e=>{const parent=e.getBoundingClientRect(),stage=e.querySelector('.scroll-watch-stage').getBoundingClientRect(),choices=e.querySelector('.motion-finish-choices').getBoundingClientRect(),cue=e.querySelector('.motion-scroll-cue').getBoundingClientRect();return {parentBottom:parent.bottom,stageBottom:stage.bottom,choicesBottom:choices.bottom,cueBottom:cue.bottom}});
   assert.ok(bounds.choicesBottom<=bounds.parentBottom+2,JSON.stringify({width,height,fraction,...bounds}));assert.ok(bounds.cueBottom<=bounds.parentBottom+2,JSON.stringify({width,height,fraction,...bounds}));
  }
  if(width===1920)await page.screenshot({path:'output/playwright/published-scroll-boundary-fixed.png'});
  report.checks.push({test:'Pinned finish controls and scroll cue stay inside their section',width,height,passed:true});
 }
 const edited=structuredClone(seed);edited.revision=currentRevision+1;edited.publishedAt=new Date().toISOString();const target=edited.catalogue.products.find(p=>p.id==='juste');target.variants[0].price='13.000';await publish(edited);
 await page.goto(base+'/watches/justdate?sku=DM-002-01');assert.equal((await page.locator('.product-price').textContent()).trim(),'KWD 13.000');
 const hidden=structuredClone(edited);hidden.revision++;hidden.catalogue.products.find(p=>p.id==='juste').published=false;await publish(hidden);
 assert.equal((await fetch(base+'/watches/justdate?sku=DM-002-01')).status,404);assert.ok(!(await(await fetch(base+'/api/storefront/catalogue')).json()).products.some(p=>p.id==='juste'));
 const restore=structuredClone(seed);restore.revision=hidden.revision+1;await publish(restore);assert.equal((await fetch(base+'/watches/justdate?sku=DM-002-01')).status,200);
 report.checks.push({test:'New publications immediately update exact prices and remove/restore unlisted watches without a running backend or frontend restart',passed:true});
 await page.setViewportSize({width:390,height:844});await page.goto(base+'/watches/justdate?sku=DM-002-01');await page.locator('.primary-purchase').click();await page.goto(base+'/checkout');await page.locator('.checkout-form').waitFor();assert.ok(await page.locator('#checkout-phone').isVisible());
 report.checks.push({test:'Checkout form stays visible while its backend is unreachable; no order submitted',passed:true});
 await page.goto(base+'/');await page.screenshot({path:'output/playwright/published-home-backend-offline-mobile.png'});
 assert.deepEqual(errors,[]);report.passed=true;await context.close();
}finally{await browser.close();await writeFile('var/published-storefront-browser.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
