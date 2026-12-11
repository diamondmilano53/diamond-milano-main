import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {chromium} from 'playwright';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=process.env.DM_TEST_OUTPUT||join(root,'output/playwright');
await mkdir(output,{recursive:true});
const socket=createServer();
await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
const port=socket.address().port;
await new Promise(resolve=>socket.close(resolve));
const base='http://127.0.0.1:'+port;
const server=spawn(process.env.PYTHON||'python',['serve.py',String(port),'127.0.0.1'],{cwd:root,windowsHide:true,stdio:['ignore','ignore','pipe']});
let serverLog='';
server.stderr.on('data',data=>serverLog=(serverLog+data).slice(-4000));
let browser;
const errors=[];
const information=['about','contact','faq','delivery','returns','watch-care','privacy','magazine','magazine/the-everyday-signature','magazine/a-study-in-shape','magazine/moments-worth-keeping'];
const watches=['justdate','gmt-master-ii','crash','tank-francaise','sweet-alhambra'];
async function ready(page){await page.waitForFunction(()=>document.querySelector('#juste-stage').dataset.ready==='true')}
async function revealed(page){await page.waitForFunction(()=>document.documentElement.dataset.opening==='complete')}
async function homeLayout(page,width,height){
 await page.goto(base+'/');await ready(page);await withinViewport(page);
 await page.keyboard.press('Tab');
 assert(await page.locator('.skip').evaluate(element=>{
  const box=element.getBoundingClientRect();
  return document.activeElement===element&&document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===element;
 }),'Keyboard skip link stays above the capsule');
 await page.keyboard.press('Tab');
 assert.equal(await page.locator('#home-watches .collection-watch').count(),5);
 assert.equal(await page.locator('#home-editorial').isVisible(),true);
 assert.equal(await page.locator('#home-editorial .magazine-card').count(),3);
 assert.equal(await page.locator('.collection-facts .fact-card').count(),4);
 assert(await page.locator('.footer-grid nav h2').evaluateAll(headings=>headings.every(heading=>parseFloat(getComputedStyle(heading).fontSize)<=18)),'Footer labels retain a compact hierarchy in both languages');
 for(const image of await page.locator('#home-editorial img').all()){
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(image=>image.decode());
  if(!await image.evaluate(image=>Boolean(image.closest('.aplus-card'))))assert(await image.getAttribute('alt'),'Editorial photographs have alternative text');
 }
 await page.evaluate(()=>scrollTo(0,0));
 const layout=await page.evaluate(()=>{
  const header=document.querySelector('.head-row'),nav=header.getBoundingClientRect();
  const art=document.querySelector('#juste-art').getBoundingClientRect();
  const grid=document.querySelector('#home-watches');
  const cards=[...grid.children].map(card=>card.getBoundingClientRect().width);
  return {columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,cards,
   radius:parseFloat(getComputedStyle(header).borderRadius),glass:getComputedStyle(header).backdropFilter,
   background:getComputedStyle(header).backgroundColor,nav:{left:nav.left,right:nav.right,bottom:nav.bottom},
   titleTop:document.querySelector('#hero-type').getBoundingClientRect().top,
   actionsBottom:document.querySelector('.hero-actions').getBoundingClientRect().bottom,
   collectionTop:document.querySelector('#home-collection').getBoundingClientRect().top,
   centre:art.x+art.width/2,contentWidth:document.documentElement.clientWidth};
 });
 assert.equal(layout.columns,width>=1280?5:width>=1024?3:2);
 assert(Math.abs(layout.cards[0]-layout.cards[4])<1,'The fifth card keeps its column width');
 assert(layout.radius>=28&&layout.glass!=='none'&&layout.background.startsWith('rgba'),'Transparent glass capsule');
 assert(layout.nav.left>=8&&layout.nav.right<=width-8,'Navbar fits the screen');
 assert(layout.collectionTop>=height-1,'Watch cards begin after the hero');
 if(width<741){
  assert(Math.abs(layout.centre-layout.contentWidth/2)<3,'Mobile watch is centred');
  assert(layout.actionsBottom<=height+1,'Both hero actions fit the first screen');
  assert(layout.titleTop>=layout.nav.bottom+8,'Navbar clears the model name');
 }
 const clipped=await page.locator('#home-watches h3').evaluateAll(items=>items.filter(item=>item.scrollWidth>item.clientWidth).map(item=>item.textContent));
 assert.deepEqual(clipped,[],'Card names fit');
}
async function withinViewport(page){
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal page overflow');
}
function observe(page){
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url())});
}
try{
 for(let attempt=0;attempt<60;attempt++){
  try{if((await fetch(base)).ok)break}catch{}
  if(attempt===59)throw Error('Preview server did not start: '+serverLog);
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 for(const route of ['/','/collection','/cart',...information.map(route=>'/'+route),...watches.map(route=>'/watches/'+route)]){
  assert.equal((await fetch(base+route,{method:'HEAD'})).status,200,route);
 }
 browser=await chromium.launch({...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'chrome'}),headless:process.env.HEADED!=='1'});
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  for(const language of ['en','ar']){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:width<741,hasTouch:width<741});
   await context.addInitScript(language=>{try{localStorage.setItem('dm.language',language)}catch{}},language);
   const page=await context.newPage();page.setDefaultTimeout(20000);observe(page);
   await homeLayout(page,width,height);
   await page.screenshot({path:join(output,'home-'+width+'-'+language+'.png')});
   await page.locator('#home-collection').screenshot({path:join(output,'home-cards-'+width+'-'+language+'.png')});
   for(const route of information){
    await page.goto(base+'/'+route);
    await page.locator('#info-title').waitFor();
    await withinViewport(page);
    assert.equal(await page.locator('html').getAttribute('dir'),language==='ar'?'rtl':'ltr');
    assert.equal(await page.locator('#hero').isVisible(),false);
    if(route==='contact')assert.equal(await page.locator('.contact-channel a').first().getAttribute('href'),'https://wa.me/96595536453');
    if(route==='faq'){
     assert.equal(await page.locator('.faq-item').count(),6);
     await page.locator('.faq-item summary').first().click();
     assert.equal(await page.locator('.faq-item').first().getAttribute('open'),'');
    }
    if(language==='en'&&width!==320&&['about','contact','faq'].includes(route)){
     await page.screenshot({path:join(output,route+'-'+width+'.png'),fullPage:true});
    }
   }
   await page.goto(base+'/');
   await page.locator('#home-editorial .magazine-card').first().click();
   await page.waitForURL(base+'/magazine/the-everyday-signature');
   await page.locator('#info-title').waitFor();
   assert.equal(await page.locator('.story-body p').count(),3);
   await page.locator('.story-product-link').click();
   await page.waitForURL(base+'/watches/justdate');await ready(page);
   await page.goto(base+'/about');
   await page.locator('#info-title').waitFor();
   await page.locator('#site-menu summary').click();
   await page.locator('#site-menu[open]').waitFor();
   await withinViewport(page);
   if(width===320&&language==='en')await page.screenshot({path:join(output,'menu-320.png')});
   await page.locator('#site-menu [data-link="contact"]').click();
   await page.waitForURL(base+'/contact');
   await page.locator('#info-title').waitFor();
   await context.close();
   console.log('PASS',width+'x'+height,language,'home card grid, capsule, first screen, information pages and menu');
  }
 }
 const landscape=await browser.newContext({viewport:{width:844,height:390},reducedMotion:'reduce'});
 const landscapePage=await landscape.newPage();observe(landscapePage);
 await landscapePage.goto(base+'/about');await landscapePage.locator('#info-title').waitFor();
 await landscapePage.locator('#site-menu summary').click();
 const menuBox=await landscapePage.locator('#site-menu nav').boundingBox();
 assert(menuBox.y+menuBox.height<=391,'Landscape navigation stays within the viewport');
 await landscapePage.locator('#site-menu [data-link="privacy"]').click();
 await landscapePage.waitForURL(base+'/privacy');
 await landscape.close();console.log('PASS landscape menu scroll and navigation');
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.addInitScript(()=>{
  window.sawLogo=false;
  new MutationObserver(()=>{if(document.documentElement?.classList.contains('dm-intro'))window.sawLogo=true})
   .observe(document,{subtree:true,attributes:true,attributeFilter:['class']});
 });
 const page=await context.newPage();observe(page);
 await page.goto(base+'/');await ready(page);await revealed(page);
 await page.locator('#home-watches .collection-watch[data-product="juste"]').click();
 await page.waitForURL(base+'/watches/justdate');await ready(page);await revealed(page);
 assert.equal(await page.evaluate(()=>window.sawLogo),true,'Home watch selection plays the reveal');
 await page.locator('#related a[data-product="forma"]').click();
 await page.waitForURL(base+'/watches/crash');await ready(page);await revealed(page);
 assert.equal(await page.evaluate(()=>window.sawLogo),true,'Related watch selection plays the reveal');
 for(const [id,slug] of [['juste','justdate'],['forma','crash'],['rettangolo','tank-francaise'],['fleur','sweet-alhambra']]){
  await page.goto(base+'/collection');
  await page.locator('#collection-watches .collection-watch[data-product="'+id+'"]').click();
  await page.waitForURL(base+'/watches/'+slug);await ready(page);await revealed(page);
  assert.equal(await page.evaluate(()=>window.sawLogo),true,'Collection model '+id+' plays the reveal');
 }
 await page.goto(base+'/collection');
 await page.locator('#collection-watches .collection-watch[data-product="timeme"]').click();
 await page.waitForURL(base+'/watches/gmt-master-ii');await ready(page);
 await revealed(page);assert.equal(await page.evaluate(()=>window.sawLogo),true);
 await page.reload();await ready(page);
 await page.waitForFunction(()=>document.documentElement.dataset.opening==='complete');
 assert.equal(await page.evaluate(()=>window.sawLogo),true);
 await page.evaluate(()=>window.sawLogo=false);
 await page.getByRole('button',{name:'Pepsi',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('#juste-stage').dataset.finish==='1');
 assert.equal(await page.evaluate(()=>window.sawLogo),false,'Bezel change does not restart the logo');
 await page.getByRole('button',{name:'WhatsApp enquiry',exact:true}).click();
 const draft=await page.locator('#drawer-content a').getAttribute('href');
 const draftURL=new URL(draft);
 assert.equal(draftURL.hostname,'wa.me');assert.equal(draftURL.pathname,'/96595536453');
 assert.match(draftURL.searchParams.get('text'),/GMT-Master II.*Pepsi/);
 await page.locator('#close').click();await page.locator('#drawer').waitFor({state:'hidden'});
 await page.locator('#add-cart').click();await page.locator('#view-cart').click();
 await page.waitForURL(base+'/cart');
 await page.locator('.cart-item').waitFor();assert.match(await page.locator('#cart-items').innerText(),/Pepsi/);
 await page.reload();await page.locator('.cart-item').waitFor();
 assert.equal(await page.locator('.cart-item').count(),1);
 console.log('PASS Home, all Collection models, related models and refresh reveal; colour changes, WhatsApp and cart');
 await context.close();
 const redirects=await browser.newContext({viewport:{width:390,height:844}});
 const redirected=await redirects.newPage();observe(redirected);
 await redirected.route(base+'/watches/justdate',route=>route.fulfill({status:308,headers:{location:base+'/watches/justdate/'}}));
 await redirected.goto(base+'/collection');
 await redirected.locator('#collection-watches .collection-watch[data-product="juste"]').click();
 await redirected.waitForURL(base+'/watches/justdate/');await ready(redirected);
 await revealed(redirected);
 await redirects.close();console.log('PASS Collection reveal rule survives a hosting trailing-slash redirect');
 const offline=await browser.newContext({offline:true,viewport:{width:390,height:844}});
 const file=await offline.newPage();observe(file);
 await file.goto(pathToFileURL(join(root,'exports/Diamond Milano - Five Watches.html')).href);await ready(file);await revealed(file);
 assert.equal(await file.locator('#home-watches .collection-watch').count(),5);
 await file.locator('#home-watches .collection-watch[data-product="rettangolo"]').click();await ready(file);await revealed(file);
 assert.equal(await file.locator('#hero-name').innerText(),'Tank Française');
 await file.locator('.head-row>nav [data-link="collection"]').click();
 assert.equal(await file.locator('#collection-watches .collection-watch').count(),28);
 await file.locator('#collection-watches .collection-watch[data-product="rettangolo"]').click();await ready(file);await revealed(file);
 await file.locator('#add-cart').click();await file.locator('#view-cart').click();
 await file.locator('.cart-item').waitFor();assert.match(await file.locator('#cart-items').innerText(),/Tank Française/);
 await file.locator('.site-footer [data-link="magazine"]').click();
 await file.locator('#info-title').waitFor();
 assert.equal(await file.locator('#info-page .magazine-card').count(),31);
 await file.locator('#info-page .magazine-card').first().click();
 await file.locator('.story-product-link').click();await ready(file);
 assert.equal(await file.locator('#hero-name').innerText(),'JustDate');
 assert.deepEqual(errors,[]);
 console.log('PASS offline home cards, Collection, model reveal and cart; no script errors or failed requests');
}finally{
 await browser?.close();server.kill();
}
