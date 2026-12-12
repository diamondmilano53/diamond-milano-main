import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const preview=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(preview.testMode&&new URL(preview.store).hostname==='127.0.0.1');
assert.ok((await fetch(preview.store)).ok,'Warm the local development build before recording');
const output='output/cinematic-scroll';await mkdir(output+'/recordings',{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const width of [1280,390]){
  const height=width===390?844:900;
  const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390,reducedMotion:'no-preference',recordVideo:{dir:output+'/recordings',size:{width,height}}});
  await context.addInitScript(()=>{sessionStorage.setItem('dm.brand-reveal.v1','seen');localStorage.setItem('dm.shop.v2',JSON.stringify({locale:'en'}))});
  const page=await context.newPage();await context.route('**/api/storefront/orders',route=>route.abort());
  await page.goto(preview.store,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
  const topOf=selector=>page.locator(selector).evaluate(el=>scrollY+el.getBoundingClientRect().top);
  const scroll=async(top,duration=900)=>page.evaluate(({top,duration})=>new Promise(resolve=>{
   const from=scrollY,start=performance.now();const tick=now=>{const p=Math.min(1,(now-start)/duration),ease=p*p*(3-2*p);window.scrollTo({top:from+(top-from)*ease,behavior:'instant'});if(p<1)requestAnimationFrame(tick);else resolve()};requestAnimationFrame(tick);
  }),{top,duration});
  const header=await page.locator('.site-header').evaluate(el=>el.offsetHeight+18);
  await page.waitForTimeout(400);await scroll((await topOf('.gulf-campaign'))+80);await page.waitForTimeout(350);
  await scroll((await topOf('.for-them-section'))-header);await page.waitForTimeout(350);
  await scroll((await topOf('.sideways-signature'))-height*.45);
  const scene=await topOf('#signature-in-motion'),sceneHeight=await page.locator('#signature-in-motion').evaluate(el=>el.offsetHeight);
  await scroll(scene-header);await page.waitForTimeout(350);
  if(width>900){const span=sceneHeight-height+header;await scroll(scene-header+span*.48,1300);await page.waitForTimeout(350);await scroll(scene-header+span*.89,1300)}
  else{await scroll(scene+sceneHeight*.35-header,1200);await page.waitForTimeout(250);await scroll(scene+sceneHeight*.65-header,1200)}
  await page.waitForTimeout(500);const stack=await topOf('#collection-features');await scroll(stack-header);await page.waitForTimeout(350);
  await scroll(stack+(width>900?700:500)-header,1300);await page.waitForTimeout(350);
  await scroll((await topOf('.arc-watch-section'))-header);await page.waitForTimeout(350);
  await page.getByRole('button',{name:'Next watches',exact:true}).click();await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Previous watches',exact:true}).click();await page.waitForTimeout(650);
  await scroll((await topOf('#our-story-feature'))-header,1100);await page.waitForTimeout(650);
  const video=page.video();await context.close();await video.saveAs(output+'/scroll-preview-'+(width===390?'mobile':'desktop')+'.webm');console.log('Saved '+width+'px scroll recording');
 }
}finally{await browser.close()}
