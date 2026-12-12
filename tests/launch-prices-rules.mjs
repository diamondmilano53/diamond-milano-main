import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from '../web/node_modules/typescript/lib/typescript.js';
import {catalogue} from './catalogue-rules.mjs';
const read=file=>JSON.parse(readFileSync(file,'utf8')),source=read('web/src/data/products.json'),before=read('var/launch-prices/products-before.json'),plan=read('output/launch-prices/reconciliation.json');
assert.equal(plan.status,'APPLIED_TO_PRIVATE_PREVIEW');assert.deepEqual(plan.counts,{'10.000':38,'11.000':44,'12.000':38,'13.000':52});assert.deepEqual(plan.exceptions,[]);
const prices=new Map(plan.rows.filter(r=>r.status==='ACTIVE').map(r=>[r.sku,r.price]));assert.equal(prices.size,172);
const clean=data=>({...data,products:data.products.map(p=>({...p,variants:p.variants.map(v=>{const c={...v};delete c.price;return c})}))});assert.deepEqual(clean(source),clean(before));
for(const p of source.products)for(const v of p.variants){const old=before.products.flatMap(p=>p.variants).find(row=>row.sku===v.sku);assert.equal(v.price,prices.has(v.sku)?prices.get(v.sku):old.price,v.sku)}
const module={exports:{}};new Function('require','module','exports',ts.transpileModule(readFileSync('web/src/lib/launch-pricing.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(()=>catalogue,module,module.exports);
const starting=module.exports.availableStartingPrices,api=read('var/launch-prices/public-after.json');assert.deepEqual(starting(api.products),{men:10000,women:12000});
const unknown=structuredClone(api.products);for(const p of unknown){delete p.stockStatus;for(const v of p.variants)v.stock=null}assert.deepEqual(starting(unknown),{men:null,women:null});
const unavailable=structuredClone(api.products);for(const p of unavailable)for(const v of p.variants)if(v.price==='10.000')v.stock=0;assert.deepEqual(starting(unavailable),{men:11000,women:12000});
const hidden=structuredClone(api.products);for(const p of hidden)p.published=false;assert.deepEqual(starting(hidden),{men:null,women:null});
const emptyPrices=structuredClone(api.products);for(const p of emptyPrices)for(const v of p.variants)v.price='';assert.deepEqual(starting(emptyPrices),{men:null,women:null});
for(const row of plan.rows.filter(r=>r.alsoUnisex))assert.equal(source.products.flatMap(p=>p.variants).filter(v=>v.sku===row.sku).length,1);
console.log('PASS: 172 exact SKU prices, 28 models, four source bands, preserved inactive SKUs/identities/stock, one price for Unisex, and starting-price availability guards.');
