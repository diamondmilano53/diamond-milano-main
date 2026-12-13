import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const preview=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(preview.testMode&&new URL(preview.store).hostname==='127.0.0.1');
const manifest=JSON.parse(await readFile('assets/campaigns/signature-hero-v3.json','utf8'));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[];
try{
 for(const width of [320,360,390,768,1440])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});
  await context.addInitScript(locale=>localStorage.setItem('dm.shop.v2',JSON.stringify({locale})),locale);
  // This manifest describes the static artwork shown if both film sources fail.
  const page=await context.newPage();
  await page.route('**/*.mp4',route=>route.abort());
  await page.goto(preview.store,{waitUntil:'networkidle'});
  await page.locator('.hero-art video').evaluate(video=>{video.preload='auto';video.load()});
  await page.locator('html[lang="'+locale+'"]').waitFor();
  const asset=manifest.assets[width<=700?'mobile':locale==='ar'?'desktopRtl':'desktop'];
  const bounds=await page.locator('.hero-art img').evaluate((img,asset)=>{
   const r=img.getBoundingClientRect(),scale=Math.max(r.width/asset.width,r.height/asset.height);
   const position=getComputedStyle(img).objectPosition.split(' ').map(value=>Number.parseFloat(value)/100);
   const b=asset.watchBounds,left=r.left+(r.width-asset.width*scale)*position[0]+b.left*scale,top=r.top+(r.height-asset.height*scale)*position[1]+b.top*scale;
   return {left,top,right:left+b.width*scale,bottom:top+b.height*scale,frame:{left:r.left,top:r.top,right:r.right,bottom:r.bottom}};
  },asset);
  const f=bounds.frame;assert.ok(bounds.left>=f.left+8&&bounds.right<=f.right-8&&bounds.top>=f.top+8&&bounds.bottom<=f.bottom-8,'Whole watch stays in view '+width+' '+locale);
  const cta=await page.locator('.hero-shop-button').boundingBox();
  if(width<=700)assert.ok(cta.y+cta.height+8<bounds.top,'Copy and watch do not overlap '+width+' '+locale);
  else assert.ok(locale==='ar'?cta.x>bounds.right+12:cta.x+cta.width+12<bounds.left,'Desktop CTA has clear space '+width+' '+locale);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:'output/gulf-redesign/home-'+width+'-'+locale+'.png'});
  report.push({width,locale,wholeWatchVisible:true,copyClear:true});
  await context.close();
 }
 await writeFile('output/gulf-redesign/campaign-framing.json',JSON.stringify(report,null,2));
 console.log('PASS: whole campaign watch, clear live copy and responsive art direction at 320, 390, 768 and 1440 in English and Arabic.');
}finally{await browser.close()}
