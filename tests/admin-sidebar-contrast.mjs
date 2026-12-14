/* Read-only production check. local mode previews only the two corrected assets. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';

if(process.env.RUN_LIVE_ADMIN_VERIFICATION!=='1')throw Error('Explicit live read-only verification flag required.');
const notePath=process.env.ADMIN_ACCESS_NOTE||path.resolve('var/production-admin-access.txt');
const owner=[...readFileSync(notePath,'utf8').matchAll(/Username:\s*([^\r\n]+)[\r\n]+Password:\s*([^\r\n]+)/g)].find(row=>row[1].trim()==='diamondmilano');
assert.ok(owner,'Approved owner access note required.');
const source=process.env.ADMIN_SIDEBAR_SOURCE==='live'?'live':'local',base='https://diamondmilano.com',out='output/playwright/admin-sidebar-contrast';mkdirSync(out,{recursive:true});
const result={source,checks:[],focusChecks:[],pageErrors:[],mutationsBlocked:[],noOrderWrites:true},focusOnly=process.env.ADMIN_SIDEBAR_FOCUS_ONLY==='1';
const browser=await chromium.launch({channel:'chrome'}),context=await browser.newContext({viewport:{width:1440,height:950},reducedMotion:'reduce',extraHTTPHeaders:{DNT:'1','Cache-Control':'no-cache'}}),page=await context.newPage();
page.setDefaultTimeout(30000);page.on('pageerror',error=>result.pageErrors.push(error.message));
await context.route('**/*',route=>{
 const request=route.request(),url=new URL(request.url());
 if(!['GET','HEAD','OPTIONS'].includes(request.method())){result.mutationsBlocked.push(request.method()+' '+url.pathname);return route.abort();}
 if(/(?:^|\.)wa\.me$|(?:^|\.)whatsapp\.com$/.test(url.hostname))return route.abort();
 if(source==='local'&&['/admin/evolix-shell.js','/admin/evolix.css'].includes(url.pathname))return route.fulfill({status:200,contentType:url.pathname.endsWith('.css')?'text/css':'application/javascript',headers:{'Cache-Control':'no-store'},body:readFileSync(path.resolve(url.pathname.slice(1)))});
 return route.continue();
});
await page.addInitScript(()=>{localStorage.setItem('dm.admin.locale','en');Object.defineProperty(navigator,'doNotTrack',{get:()=> '1',configurable:true});});
async function ready(){await page.waitForFunction(()=>document.body.classList.contains('dmux-shell')&&document.querySelector('#panel')?.getAttribute('aria-busy')==='false');}
async function contrast(link,state,meta){
 const value=await link.evaluate(element=>{
  const parse=text=>{const parts=text.match(/[\d.]+/g)?.map(Number)||[];return [parts[0]||0,parts[1]||0,parts[2]||0,parts[3]??1];};
  const over=(top,bottom)=>[...top.slice(0,3).map((n,i)=>n*top[3]+bottom[i]*(1-top[3])),1];
  const chain=[];for(let parent=element;parent;parent=parent.parentElement)chain.unshift(parent);
  let background=[255,255,255,1];for(const item of chain)background=over(parse(getComputedStyle(item).backgroundColor),background);
  const style=getComputedStyle(element),foreground=over(parse(style.color),background);
  const luminance=color=>color.slice(0,3).map(n=>{const c=n/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
  const a=luminance(foreground),b=luminance(background);
  return {view:element.dataset.tab,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),foreground:style.color,background:style.backgroundColor,classes:element.className,title:element.title};
 });
 assert.ok(value.ratio>=4.5,JSON.stringify({...meta,state,...value}));assert.ok(!/\bbutton\b|\bsecondary\b/.test(value.classes),'Standalone button classes remain on '+value.view);
 result.checks.push({...meta,state,...value,ratio:Number(value.ratio.toFixed(2))});
}
try{
 // APIRequestContext deliberately performs only the one authorized sign-in write.
 const login=await context.request.post(base+'/api/storefront/admin/login',{headers:{Origin:base},data:{username:owner[1].trim(),password:owner[2]}});assert.equal(login.status(),200,'Owner sign-in unavailable');
 await page.goto(base+'/admin/diamond-milano?view=settings',{waitUntil:'domcontentloaded'});await ready();
 for(const width of [1440,390])for(const locale of ['en','ar'])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:950});
  await page.evaluate(({locale,theme})=>{if(document.documentElement.lang!==locale)document.querySelector('#dmux-language').click();document.documentElement.dataset.adminTheme=theme;}, {locale,theme});await ready();
  if(width===390&&!await page.locator('body').evaluate(body=>body.classList.contains('sidebar-open')))await page.locator('#toggle-nav').click();
  for(const toggle of await page.locator('.dmux-group-toggle[aria-expanded=false]:visible').all())await toggle.click();
  const links=page.locator('#control-navigation .dmux-nav-link:visible'),count=await links.count();assert.ok(count>=20);
  for(let index=0;index<count;index++){
   const link=links.nth(index);await link.scrollIntoViewIfNeeded();await page.mouse.move(width-10,940);
   if(focusOnly){
    await page.keyboard.press('Tab');await link.focus();
    const focus=await link.evaluate(element=>{
     const rgb=value=>(value.match(/[\d.]+/g)||[]).map(Number),lum=rgb=>rgb.slice(0,3).map(n=>{const c=n/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0),style=getComputedStyle(element),a=lum(rgb(style.outlineColor)),b=lum(rgb(getComputedStyle(element.closest('.admin-sidebar')).backgroundColor));
     return {view:element.dataset.tab,visible:element.matches(':focus-visible'),outline:style.outlineColor,width:style.outlineWidth,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
    });assert.ok(focus.visible);assert.ok(parseFloat(focus.width)>=2);assert.ok(focus.ratio>=3,JSON.stringify(focus));result.focusChecks.push({width,locale,theme,...focus,ratio:Number(focus.ratio.toFixed(2))});continue;
   }
   await link.evaluate(e=>e.setAttribute('aria-current','false'));await contrast(link,'normal',{width,locale,theme});
   await link.hover();await contrast(link,'hover',{width,locale,theme});
   await link.focus();await contrast(link,'focus',{width,locale,theme});
   await link.evaluate(e=>e.setAttribute('aria-current','page'));await contrast(link,'current',{width,locale,theme});
   await link.evaluate(e=>e.setAttribute('aria-current','false'));
  }
  const settings=page.locator('#control-navigation [data-tab=settings]');await settings.scrollIntoViewIfNeeded();await settings.evaluate(e=>e.setAttribute('aria-current','page'));
  if(locale==='en'&&theme==='light')await page.locator('.admin-sidebar').screenshot({path:out+'/sidebar-'+width+'.png',mask:[page.locator('.sidebar-profile')],maskColor:'#243a30'});
  if(width===1440){await page.locator('#toggle-nav').click();assert.ok(await page.locator('body').evaluate(b=>b.classList.contains('sidebar-collapsed')));for(const link of await page.locator('#control-navigation .dmux-nav-link:visible').all()){assert.ok(await link.getAttribute('title'));assert.ok((await link.getAttribute('title')).length>1);assert.equal(await link.locator('.nav-label').isVisible(),false);}await page.locator('#toggle-nav').click();}
 }
 assert.deepEqual(result.pageErrors,[]);assert.deepEqual(result.mutationsBlocked,[]);result.passed=true;result.minimumContrast=result.checks.length?Math.min(...result.checks.map(row=>row.ratio)):null;result.minimumFocusContrast=result.focusChecks.length?Math.min(...result.focusChecks.map(row=>row.ratio)):null;console.log(JSON.stringify({passed:true,source,checks:result.checks.length,focusChecks:result.focusChecks.length,minimumContrast:result.minimumContrast,minimumFocusContrast:result.minimumFocusContrast,errors:result.pageErrors}));
}catch(error){result.passed=false;result.failure=String(error.message).split(owner[2]).join('[redacted]');throw Error(result.failure);}finally{writeFileSync(out+'/'+(focusOnly?'focus-result.json':'result.json'),JSON.stringify(result,null,2));await context.close();await browser.close();}
