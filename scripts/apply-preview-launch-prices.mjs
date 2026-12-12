import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const preview=await read('var/catalogue-review/private-preview.json'),plan=await read('var/launch-prices/reconciled.json');
assert.ok(preview.testMode&&preview.api==='http://127.0.0.1:54957'&&new URL(preview.store).hostname==='127.0.0.1','Only the isolated loopback preview may be updated');
assert.equal(plan.status,'READY');assert.deepEqual(plan.exceptions,[]);assert.equal(plan.activeFinishes,172);
assert.equal(createHash('sha256').update(await readFile(plan.source)).digest('hex'),plan.sourceSHA256,'Source workbook changed; reconcile again');
if(!process.argv.includes('--apply')){console.log(JSON.stringify({status:'DRY_RUN',counts:plan.counts,exceptions:plan.exceptions}));process.exit(0)}
const login=await fetch(preview.api+'/api/storefront/admin/login',{method:'POST',headers:{Origin:preview.store,'Content-Type':'application/json'},body:JSON.stringify({username:'test-owner',password:'Owner-test-password-2026!'})});assert.equal(login.status,200);
const cookie=login.headers.getSetCookie().map(s=>s.split(';')[0]).join(';'),session=await login.json();
const state=await(await fetch(preview.api+'/api/storefront/admin/state',{headers:{Cookie:cookie}})).json();assert.ok(state.authenticated&&state.csrf);
async function api(route,body){const r=await fetch(preview.api+route,{method:body?'PUT':'GET',headers:{Origin:preview.store,Cookie:cookie,'X-CSRF-Token':state.csrf,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});assert.equal(r.status,200,route+' '+await r.clone().text());return r.json()}
const baseline=await read('var/launch-prices/native-before.json'),adminBefore=await read('var/launch-prices/admin-before.json');
const all=await api('/api/storefront/admin/bootstrap'),live=[];
assert.equal(all.totals.orders,adminBefore.totals.orders,'Order records changed before this import');
for(const p of baseline){const result=await api('/api/storefront/admin/native/products/'+p.productId+'/variants');live.push({...p,variants:result.variants})}
const rows=plan.rows.filter(r=>r.status==='ACTIVE'),priceMap=new Map(rows.map(r=>[r.sku,r.price])),updates=[];
const withoutPrices=v=>{const copy=structuredClone(v);delete copy.selling_price;delete copy.price_on_request;delete copy.updated_at;return copy};
for(const p of live)for(const v of p.variants){const original=baseline.find(x=>x.productId===p.productId).variants.find(x=>x.id===v.id);assert.ok(original);assert.deepEqual(withoutPrices(v),withoutPrices(original),'Status, identity or inventory changed: '+v.sku);if(!priceMap.has(v.sku))assert.deepEqual(v,original,'Inactive SKU changed');else assert.ok(v.selling_price===original.selling_price||v.selling_price===priceMap.get(v.sku),'A later owner price exists; stop and reconcile '+v.sku)}
for(const row of rows){
 const p=live.find(p=>p.productId===row.nativeProductId),variant=p.variants.find(v=>v.id===row.nativeId);
 assert.equal(variant.sku,row.sku);assert.equal(variant.status,'ACTIVE');
 if(variant.selling_price===row.price&&variant.price_on_request===false)continue;
 // This is the same native variant save route used by the admin. Preserve every other editable field.
 const saved=await api('/api/storefront/admin/native/products/'+p.productId+'/variants/'+variant.id,{...variant,selling_price:row.price,price_on_request:false});
 assert.equal(saved.selling_price,row.price);assert.equal(saved.price_on_request,false);assert.deepEqual(withoutPrices(saved),withoutPrices(variant));updates.push(row.sku);
}
const after=await api('/api/storefront/admin/bootstrap'),publicCatalogue=await api('/api/storefront/catalogue');
const strip=products=>products.map(p=>({...p,variants:p.variants.map(v=>{const copy={...v};delete copy.price;return copy})}));
assert.deepEqual(strip(after.products),strip(adminBefore.products),'Non-price storefront data changed');assert.equal(after.totals.orders,adminBefore.totals.orders);
for(const row of plan.rows){const p=after.products.find(p=>p.variants.some(v=>v.sku===row.sku)),v=p.variants.find(v=>v.sku===row.sku);assert.equal(v.price,row.status==='ACTIVE'?row.price:row.beforePrice,row.sku)}
const sourceText=await readFile('web/src/data/products.json','utf8'),source=JSON.parse(sourceText),before=await read('var/launch-prices/products-before.json');
const sourceStrip=p=>({...p,products:p.products.map(p=>({...p,variants:p.variants.map(v=>{const c={...v};delete c.price;return c})}))});
assert.deepEqual(sourceStrip(source),sourceStrip(before),'Seed identity, stock, assets or other data changed');
for(const p of source.products)for(const v of p.variants)if(priceMap.has(v.sku))v.price=priceMap.get(v.sku);
for(const sku of ['DM-002-02','DM-021-05'])assert.equal(source.products.flatMap(p=>p.variants).find(v=>v.sku===sku).price,before.products.flatMap(p=>p.variants).find(v=>v.sku===sku).price);
const newline=sourceText.includes('\r\n')?'\r\n':'\n';await writeFile('web/src/data/products.json',(JSON.stringify(source,null,2)+'\n').replace(/\n/g,newline));
const nativeAfter=[];
for(const p of baseline){const current=await api('/api/storefront/admin/native/products/'+p.productId+'/variants');nativeAfter.push({...p,variants:current.variants});for(const v of current.variants){const old=p.variants.find(x=>x.id===v.id);if(!priceMap.has(v.sku))assert.deepEqual(v,old);else{assert.deepEqual(withoutPrices(v),withoutPrices(old));assert.equal(v.price_on_request,false);assert.equal(v.selling_price,priceMap.get(v.sku))}}}
const result={...plan,status:'APPLIED_TO_PRIVATE_PREVIEW',updatedAt:new Date().toISOString(),updatedThisRun:updates.length,updatedSKUs:updates,updatedByPrice:Object.fromEntries(Object.entries(plan.counts).map(([price])=>[price,rows.filter(r=>r.price===price&&updates.includes(r.sku)).length])),pricingPath:'Existing authenticated PUT /api/storefront/admin/native/products/:id/variants/:variant with explicit selling_price and price_on_request=false. Variant prices override the unchanged parent fallback. Seed prices are updated by exact SKU for private preview restarts.',inactiveUnchanged:['DM-002-02','DM-021-05'],ordersBefore:adminBefore.totals.orders,ordersAfter:after.totals.orders,stockChanged:false,exceptions:[]};
await writeFile('var/launch-prices/admin-after.json',JSON.stringify(after,null,2));await writeFile('var/launch-prices/native-after.json',JSON.stringify(nativeAfter,null,2));await writeFile('var/launch-prices/public-after.json',JSON.stringify(publicCatalogue,null,2));await writeFile('output/launch-prices/reconciliation.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,updated:updates.length,counts:result.updatedByPrice,inactiveUnchanged:result.inactiveUnchanged,orders:after.totals.orders,exceptions:result.exceptions}));
