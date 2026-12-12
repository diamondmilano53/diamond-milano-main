import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const {store,testMode}=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));assert.ok(testMode&&new URL(store).hostname==='127.0.0.1');
const manifest=JSON.parse(await readFile('assets/campaigns/datejust-dm00201-editorial-blue-v2.json','utf8'));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[];
await mkdir('output/editorial-blue',{recursive:true});
try{
 for(const width of [390,768,1440])for(const locale of ['en','ar']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(locale=>{if(!localStorage.getItem('dm.shop.v2'))localStorage.setItem('dm.shop.v2',JSON.stringify({locale}))},locale);
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(store,{waitUntil:'networkidle'});await page.locator('html[lang="'+locale+'"]').waitFor();
  const section=page.locator('.brand-editorial-blue');await section.scrollIntoViewIfNeeded();
  await section.locator('img').evaluate(img=>img.decode());await page.evaluate(()=>document.fonts.ready);
  const source=await section.locator('img').evaluate(img=>img.currentSrc);assert.ok(source.includes(width<=700?'editorial-blue-mobile-v2':'editorial-blue-v2'));
  const asset=manifest.assets[width<=700?'mobile':'desktop'];
  const frames=await section.locator('img').evaluate((img,asset)=>{
   const rect=img.getBoundingClientRect(),style=getComputedStyle(img),scale=(style.objectFit==='contain'?Math.min:Math.max)(rect.width/asset.width,rect.height/asset.height),b=asset.watchBounds;
   const left=rect.x+(rect.width-asset.width*scale)/2+b.left*scale,top=rect.y+(rect.height-asset.height*scale)/2+b.top*scale;
   const clip=img.parentElement.getBoundingClientRect();return {left,top,right:left+b.width*scale,bottom:top+b.height*scale,clip:{left:clip.left,top:clip.top,right:clip.right,bottom:clip.bottom}};
  },asset);
  assert.ok(frames.left>=frames.clip.left+5&&frames.right<=frames.clip.right-5&&frames.top>=frames.clip.top+5&&frames.bottom<=frames.clip.bottom-5,'Whole selected watch stays visible');
  const copy=await section.locator(':scope>div').boundingBox();if(width>700)assert.ok(copy.x>=frames.right+12,'Copy stays clear of the watch');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  assert.equal(await section.getByRole('link').getAttribute('href'),'/our-story');
  await section.screenshot({path:'output/editorial-blue/our-story-'+width+'-'+locale+'.png',style:'.site-header,.mobile-store-dock,.gulf-whatsapp{visibility:hidden!important}'});
  report.push({width,locale,source,wholeWatchVisible:true,errors});await context.close();
 }
 await writeFile('output/editorial-blue/validation.json',JSON.stringify(report,null,2));console.log('PASS: blue editorial image, complete watch, readable live copy, English/Arabic, desktop/tablet/mobile.');
}finally{await browser.close()}
