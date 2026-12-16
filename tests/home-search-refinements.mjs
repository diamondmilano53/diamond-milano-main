import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const base=process.env.SEO_TEST_ORIGIN||'http://127.0.0.1:54968',out=process.env.SEO_TEST_OUTPUT||'output/playwright/home-search-refinements';
mkdirSync(out,{recursive:true});
const report={origin:base,pages:[],images:[],ordersCreated:0};
const schemas=html=>[...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{const data=JSON.parse(m[1]);return data['@graph']||[data]});
try{
 for(const ar of [false,true]){
  const path=ar?'/ar':'/',response=await fetch(base+path);assert.equal(response.status,200);const html=await response.text(),data=schemas(html),origin='https://diamondmilano.com';
  assert.ok(html.includes('lang="'+(ar?'ar':'en')+'"'));assert.ok(html.includes('dir="'+(ar?'rtl':'ltr')+'"'));
  const links=[...html.matchAll(/<link\b[^>]*>/g)].map(m=>Object.fromEntries([...m[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>[a[1].toLowerCase(),a[2]])));
  assert.ok(links.some(l=>l.hreflang==='en-KW'&&new URL(l.href).href===origin+'/'));assert.ok(links.some(l=>l.hreflang==='ar-KW'&&l.href===origin+'/ar'));assert.equal(new URL(links.find(l=>l.rel==='canonical').href).href,origin+path);
  const headings=[...html.matchAll(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/g)];assert.equal(headings.filter(h=>h[1]==='1').length,1);
  for(const h of headings)assert.ok(/\bid="[^"]+"/.test(h[2]),'Heading has stable fragment id: '+h[3].slice(0,90));
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'Unique IDs');
  assert.ok(headings[0][3].includes(ar?'ساعات في الكويت':'Watches in Kuwait'));
  assert.ok(html.includes('free-delivery-kuwait')&&html.includes('watch-payment-kuwait')&&html.includes('watch-cost-kuwait'));assert.ok(html.includes('<dl>'));
  assert.ok(!html.includes('No watches match.'));assert.ok(!html.includes('time-me-logo-v1.png'));
  const search=html.match(/<dialog\b[^>]*id="watch-search-dialog"[\s\S]*?<\/dialog>/)?.[0];assert.ok(search&&!search.includes('<form')&&!search.includes('<a '),'Closed search remains empty');
  const store=data.find(s=>[s['@type']].flat().includes('Store'));assert.equal(store.currenciesAccepted,'KWD');assert.equal(store.areaServed.name,'Kuwait');assert.equal(store.openingHours,'Mo-Su 00:00-23:59');assert.equal(store.openingHoursSpecification[0].dayOfWeek.length,7);assert.ok(!('geo' in store),'Coordinates remain unverified');
  const page=data.find(s=>s['@type']==='WebPage');assert.equal(page.inLanguage,ar?'ar-KW':'en-KW');assert.equal(page.url,origin+path);assert.ok(page.description);
  const site=data.find(s=>s['@type']==='WebSite');assert.equal(site.potentialAction.target.urlTemplate,'https://diamondmilano.com/collection?q={search_term_string}');
  for(const script of html.matchAll(/<script\b[^>]*src="[^"]+"[^>]*>/g))assert.ok(/\basync(?:=|\s|>)/.test(script[0])||/\bdefer(?:=|\s|>)/.test(script[0])||/noModule|type="module"/.test(script[0]),'No blocking executable script '+script[0]);
  report.pages.push({path,ssrLanguage:true,reciprocalLanguages:true,canonical:true,headingsWithIds:headings.length,closedSearchEmpty:true,businessSchema:true});
 }
 for(const path of ['/media/24','/media/158','/media/aplus-r03-v02','/brands/time-me-logo-v1.webp']){const r=await fetch(base+path,{method:'HEAD'});assert.equal(r.status,200);assert.ok(r.headers.get('content-type').includes('image/webp'));report.images.push({path,status:r.status,type:r.headers.get('content-type')});}
 const r=await fetch(base+'/sitemap.xml');assert.equal(r.status,200);const xml=await r.text(),urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.ok(urls.includes('https://diamondmilano.com/ar'));assert.equal(urls.filter(u=>u.includes('/watches/')).length,346);report.sitemapEntries=urls.length;
 const llms=await(await fetch(base+'/llms.txt')).text();assert.ok(llms.includes('https://diamondmilano.com/ar)'));
 report.passed=true;
}catch(error){report.failure=error.message;process.exitCode=1;}finally{writeFileSync(out+'/http-validation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
