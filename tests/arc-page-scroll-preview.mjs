import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const preview=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(preview.testMode&&new URL(preview.store).hostname==='127.0.0.1');
const output='output/arc-page-scroll';await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[];
try{
 for(const width of [1440,768,390])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:850},reducedMotion:'no-preference',isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(locale=>{sessionStorage.setItem('dm.brand-reveal.v1','seen');localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/api/storefront/orders',route=>route.abort());
  await page.goto(preview.store,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();await page.waitForFunction(()=>document.documentElement.dataset.cinematicMotion);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(250);
  assert.equal(await page.locator('.campaign-controls').count(),0);assert.equal(await page.locator('.campaign-dots').count(),0);
  assert.equal(await page.locator('.gulf-campaign').getAttribute('data-campaign-sku'),'DM-002-01');
  const arc=page.locator('.arc-watch-viewport'),section=page.locator('#watch-arc'),card=page.locator('.arc-card-shell').nth(2);
  await arc.waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('.arc-watch-viewport').dataset.scrollDriven==='true');
  const sectionTop=await section.evaluate(el=>scrollY+el.getBoundingClientRect().top);
  const jump=async y=>{await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);await page.waitForFunction(()=>{const t=getComputedStyle(document.querySelector('#smooth-content')).transform;return t==='none'||Math.abs(new DOMMatrixReadOnly(t).m42+scrollY)<2});await page.waitForTimeout(100)};
  const header=await page.locator('.site-header').evaluate(el=>el.offsetHeight+12),start=sectionTop-header;
  await jump(start+80);const first=(await card.boundingBox()).x;
  await jump(start+340);await page.waitForFunction(first=>document.querySelectorAll('.arc-card-shell')[2].getBoundingClientRect().x>first+50,first,{timeout:5000});const down=(await card.boundingBox()).x;assert.ok(down>first+50,'Downward page scroll moves the actual cards to the physical right '+width+' '+locale);
  await jump(start+80);const back=(await card.boundingBox()).x;assert.ok(back<down-50,'Upward scroll moves cards left');assert.ok(Math.abs(back-first)<5,'Reversing page scroll restores the same position');
  const before=await arc.evaluate(el=>el.scrollLeft);
  await page.getByRole('button',{name:locale==='ar'?'الساعات التالية':'Next watches',exact:true}).click();
  await page.waitForFunction(before=>Math.abs(document.querySelector('.arc-watch-viewport').scrollLeft-before)>25,before);
  await page.waitForTimeout(450);await arc.focus();const keyBefore=await arc.evaluate(el=>el.scrollLeft);await page.keyboard.press(locale==='ar'?'ArrowRight':'ArrowLeft');
  await page.waitForFunction(before=>Math.abs(document.querySelector('.arc-watch-viewport').scrollLeft-before)>20,keyBefore);
  await page.evaluate(()=>document.activeElement?.blur());
  await jump(sectionTop-100);await page.screenshot({path:output+'/arc-'+width+'-'+locale+'.png'});
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('.arc-watch-viewport').dataset.scrollDriven==='false');await page.waitForTimeout(300);
  const reducedBefore=await arc.evaluate(el=>el.scrollLeft);await jump(sectionTop+130);assert.ok(Math.abs((await arc.evaluate(el=>el.scrollLeft))-reducedBefore)<2,'Reduced motion disables page-driven horizontal movement');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  report.push({width,locale,scrollDown:'right',scrollUp:'left',reversible:true,buttons:true,keyboard:true,reducedMotion:true,heroControlsRemoved:true,errors});
  if(width===768&&locale==='en'){const hero=await page.locator('.gulf-campaign').getAttribute('data-slide');await page.waitForTimeout(5300);assert.equal(await page.locator('.gulf-campaign').getAttribute('data-slide'),hero,'Hero remains still without controls')}
  await context.close();console.log('PASS page-linked arc',width,locale);
 }
 await writeFile(output+'/validation.json',JSON.stringify(report,null,2));
}finally{await browser.close()}
