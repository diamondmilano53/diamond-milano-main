import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
export async function checkShopperFlow({page,server,approved}){
 const active=approved.filter(r=>r.active),dir='output/catalogue-review';await mkdir(dir,{recursive:true});
 const visit=async path=>{await page.goto(server.base+path,{waitUntil:'networkidle'});await page.locator('.site-header').waitFor()};
 const skus=async()=>{await page.locator('.collection-page[data-ready=true]').waitFor();await page.locator('.layout-select select').selectOption('finish');return page.locator('.collection-grid .product-card').evaluateAll(cards=>cards.map(c=>c.dataset.sku).sort())};
 const expectedGender=gender=>active.filter(r=>r.gender===gender).map(r=>r.sku).sort();
 const time=active.filter(r=>r.brand==='time-me').map(r=>r.sku).sort();
 for(const width of [1440,390,320]){
  await page.setViewportSize({width,height:1000});
  for(const locale of ['en','ar']){
   await visit('/');
   if(await page.locator('html').getAttribute('lang')!==locale)await page.locator('.language-button').click();
   await page.locator('html[dir="'+(locale==='ar'?'rtl':'ltr')+'"]').waitFor();
   const feature=page.locator('.service-strip + .time-me-feature');await feature.waitFor();
   assert.ok((await feature.locator('img').getAttribute('src')).includes('time-me-dm00102-macro-v2'));
   assert.equal(await feature.getByRole('link').getAttribute('href'),'/collection?brand=time-me');
   await feature.screenshot({path:dir+'/time-me-'+width+'-'+locale+'.png'});
   await feature.getByRole('link').click();await page.locator('.collection-grid').waitFor();assert.deepEqual(await skus(),time);
   for(const [q,extra,expected] of [['men','',expectedGender('men')],["women's JustDate",'',expectedGender('women')],['DM-002-04','',['DM-002-04']],['DM-002-02','',[]],['DM-021-05','',[]],['Time Me','',time],['Diamond Milano','',active.filter(r=>r.brand==='diamond-milano').map(r=>r.sku).sort()],['Time Me','&gender=men',active.filter(r=>r.brand==='time-me'&&r.gender==='men').map(r=>r.sku).sort()],['','&gender=review',active.filter(r=>r.gender==='review').map(r=>r.sku).sort()],['','&gender=unisex',active.filter(r=>r.gender==='unisex'||r.alsoUnisex).map(r=>r.sku).sort()]]){
    await visit('/collection?q='+encodeURIComponent(q)+extra);assert.deepEqual(await skus(),expected,q+' at '+width+' '+locale);
   }
   await visit('/collection?gender=men&q=women');await page.locator('.search-conflict').waitFor();assert.equal((await skus()).length,0);
   await page.locator('.search-conflict button').click();assert.deepEqual(await skus(),expectedGender('women'));
   await visit('/collection?brand=time-me&min=1&sort=price-asc');assert.deepEqual(await skus(),time);assert.equal(await page.locator('.price-filter input').first().isDisabled(),true);
   await visit('/collection?gender=men');await page.locator('.header-tools .icon-button').first().click();await page.locator('#watch-search').fill("women's JustDate");assert.equal(await page.locator('.search-results a').count(),0);await page.locator('.search-dialog .search-conflict').waitFor();await page.keyboard.press('Escape');
   await visit('/collection?q='+encodeURIComponent("women's JustDate"));
   await page.locator('[data-sku="DM-002-04"] .product-card-copy').click();await page.locator('.product-page').waitFor();
   assert.equal(await page.locator('.product-page').getAttribute('data-selected-sku'),'DM-002-04');assert.equal(await page.locator('h1').innerText(),locale==='ar'?'ليدي ديت جست':'Lady-Datejust');
   await page.locator('.finish-options button').last().click();await page.waitForURL(/sku=/);await page.waitForLoadState('networkidle');
   const sku=await page.locator('.product-page').getAttribute('data-selected-sku'),expected=active.find(r=>r.sku===sku);
   assert.equal(expected.gender,'women');assert.ok((await page.locator('.product-main-photo img').getAttribute('src')).includes(expected.hero));
   assert.equal(new URL(await page.locator('.finish-share').getAttribute('href'),server.base).searchParams.get('sku'),sku);
   const quote=new URL(await page.getByTestId('price-inquiry').getAttribute('href'));assert.equal(quote.hostname,'wa.me');const message=quote.searchParams.get('text');assert.ok(message.includes(sku)&&message.includes(locale==='ar'?'سيرينا':'Serena')&&message.includes(locale==='ar'?'دايموند ميلانو':'Diamond Milano'));
   assert.equal(await page.locator('input[name=street]').count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width+' '+locale);
  }
 }
 await page.setViewportSize({width:1440,height:1000});await visit('/');if(await page.locator('html').getAttribute('lang')!=='en')await page.locator('.language-button').click();
 // Check every actual server route, not just the helper that produces its URL.
 for(let i=0;i<active.length;i+=4)await Promise.all(active.slice(i,i+4).map(async row=>{
  const slug=row.modelId==='timeme'?'time-me-sport-watch':row.slug,url=server.base+'/watches/'+slug+'?sku='+row.sku;
  const response=await fetch(url),html=await response.text();assert.equal(response.status,200,row.sku);
  assert.ok(html.includes('data-selected-sku="'+row.sku+'"'),row.sku+' selected reference');
  const gallery=html.split('class="product-main-photo"')[1]?.split('</button>')[0];
  assert.ok(gallery?.includes('/media/'+row.hero),row.sku+' exact hero');
  assert.ok(html.includes('?sku='+row.sku),row.sku+' share URL');
  if(row.modelId==='timeme'){assert.ok(html.includes('GMT-Master II'));assert.ok(html.includes('Replica design'));}
 }));
 for(const sku of ['DM-002-02','DM-021-05']){const row=approved.find(r=>r.sku===sku);assert.equal((await fetch(server.base+'/watches/'+row.slug+'?sku='+sku)).status,404);}
 console.log('PASS: all 172 server-rendered SKU routes and imagery; Time Me feature/CTA, brands, audience search, swatches and inquiry on desktop, 390/320px and English/RTL.');
}
