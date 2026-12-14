import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const origin='http://127.0.0.1:54960',fixture='http://127.0.0.1:5195',out='output/playwright/admin-redesign/routes';
mkdirSync(out,{recursive:true});
const marker=await(await fetch(fixture+'/__preview/status')).json();assert.equal(marker.synthetic,true);assert.equal(marker.production,false);
const browser=await chromium.launch({channel:'chrome'}),results=[];
async function ready(page){await page.waitForFunction(()=>document.body.classList.contains('dmux-shell')&&document.querySelector('#panel')?.getAttribute('aria-busy')==='false');}
async function inspect(page,meta){
 await ready(page);await page.waitForTimeout(2400);
 if(await page.locator('#panel').innerText().then(t=>t.includes('Too many requests'))){await page.waitForTimeout(55000);await page.evaluate(()=>render());await ready(page);await page.waitForTimeout(2000);}
 const data=await page.evaluate(()=>({title:document.querySelector('#page-title').textContent,dir:document.documentElement.dir,theme:document.documentElement.dataset.adminTheme,width:innerWidth,scroll:document.documentElement.scrollWidth,panelText:document.querySelector('#panel').innerText.slice(0,450),errors:[...document.querySelectorAll('#panel .dmux-state-error')].map(e=>e.innerText),offenders:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('[hidden]')}).slice(0,6).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))}));
 const result={...meta,...data};results.push(result);writeFileSync(out+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify({...meta,title:data.title,errors:data.errors,overflow:data.scroll>data.width+2}));return result;
}
try {
 for(const role of ['owner','super','catalogue','orders']){
  const context=await browser.newContext({viewport:{width:1440,height:960}}),page=await context.newPage(),pageErrors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>pageErrors.push(e.message));await context.route('https://wa.me/**',r=>r.fulfill({status:204}));
  await page.goto(fixture+'/__preview/admin?role='+role,{waitUntil:'networkidle'});await ready(page);
  const tabs=await page.evaluate(()=>[...new Set([...state.account.tabs,'inventory','workspace'])].filter(v=>window.DMAdminCanView(v)));
  for(const view of tabs){await page.evaluate(v=>window.DMAdminNavigate(v),view);await inspect(page,{role,view,mode:'desktop-en-light'});}
  for(const endpoint of ['reporting?range=last30','workspace-summary','catalogue-workspace/assets','buyer-profile/account:00000000-0000-0000-0000-000000000000','order-history/PREVIEW-000001']){
    const response=await context.request.get(origin+'/api/storefront/admin/control/'+endpoint);results.push({type:'permission',role,endpoint,status:response.status()});
  }
  results.push({type:'pageerrors',role,errors:pageErrors});
  if(role==='owner'){
   for(const width of [390,768,1440])for(const locale of ['en','ar'])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:960});await page.evaluate(({locale,theme})=>{localStorage.setItem('dm.admin.locale',locale);localStorage.setItem('dm-admin-theme',theme);document.documentElement.dataset.adminTheme=theme;},{locale,theme});
    await page.reload({waitUntil:'networkidle'});await ready(page);
    // Shell locale is initialized from storage; theme may use the original preference key.
    await page.evaluate(theme=>{document.documentElement.dataset.adminTheme=theme;},theme);
    for(const view of ['dashboard','orders','products','images','analytics','settings'].filter(v=>tabs.includes(v))){
     await page.evaluate(v=>window.DMAdminNavigate(v),view);const result=await inspect(page,{role,view,mode:`${width}-${locale}-${theme}`});
     if(['dashboard','orders','images','settings'].includes(view)&&(width===390||width===1440)&&locale==='ar'&&theme==='dark')await page.screenshot({path:`${out}/${view}-${width}-ar-dark.png`});
    }
   }
  }
  await context.close();
 }
}finally{writeFileSync(out+'/results.json',JSON.stringify(results,null,2));await browser.close();}
const issues=results.filter(r=>r.errors?.length||r.scroll>r.width+2);console.log('ISSUES',JSON.stringify(issues.map(r=>({role:r.role,view:r.view,mode:r.mode,scroll:r.scroll,width:r.width,errors:r.errors,offenders:r.offenders})),null,2));
writeFileSync(out+'/issues.json',JSON.stringify(issues,null,2));
