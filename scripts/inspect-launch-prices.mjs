import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const preview=JSON.parse(await readFile('var/catalogue-review/private-preview.json','utf8'));
assert.ok(preview.testMode&&preview.api==='http://127.0.0.1:54957'&&new URL(preview.store).hostname==='127.0.0.1','Use the isolated local preview only');
const login=await fetch(preview.api+'/api/storefront/admin/login',{method:'POST',headers:{Origin:preview.store,'Content-Type':'application/json'},body:JSON.stringify({username:'test-owner',password:'Owner-test-password-2026!'})});
assert.equal(login.status,200);const cookie=login.headers.getSetCookie().map(s=>s.split(';')[0]).join(';');
const get=async route=>{const r=await fetch(preview.api+route,{headers:{Origin:preview.store,Cookie:cookie}});assert.equal(r.status,200,route);return r.json()};
const bootstrap=await get('/api/storefront/admin/bootstrap'),native=[];
for(const product of bootstrap.products){const v=await get('/api/storefront/admin/native/products/'+product.nativeId+'/variants');native.push({productId:product.nativeId,storeId:product.id,modelSku:product.sku,...v})}
const stock=native.flatMap(p=>p.variants).reduce((a,v)=>(a[v.stock_status]=(a[v.stock_status]||0)+1,a),{});
await mkdir('var/launch-prices',{recursive:true});
await writeFile('var/launch-prices/admin-before.json',JSON.stringify(bootstrap,null,2));
await writeFile('var/launch-prices/native-before.json',JSON.stringify(native,null,2));
console.log(JSON.stringify({models:bootstrap.products.length,variants:native.reduce((n,p)=>n+p.variants.length,0),stock,nativePriceSample:native[0].variants.slice(0,2).map(v=>({id:v.id,sku:v.sku,status:v.status,stock_status:v.stock_status,inventory_quantity:v.inventory_quantity,selling_price:v.selling_price,price_on_request:v.price_on_request})),ordersBefore:bootstrap.totals.orders}));
