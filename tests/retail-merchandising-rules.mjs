import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from '../web/node_modules/typescript/lib/typescript.js';
import {catalogue,filters} from './catalogue-rules.mjs';
const require=createRequire(import.meta.url),seed=JSON.parse(readFileSync('web/src/data/products.json','utf8'));
const module={exports:{}};
new Function('require','module','exports',ts.transpileModule(readFileSync('web/src/lib/home-merchandising.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(name=>({'./filters':filters,'./catalogue':catalogue}[name]||require(name)),module,module.exports);
const {shoppingShortcuts,featuredFinishes,collectionFeatures,actualPriceBands}=module.exports;
const shortcuts=shoppingShortcuts(seed);assert.equal(shortcuts.length,6);
for(const link of shortcuts){
 assert.ok(link.count>0);assert.ok(link.row.variant.active!==false);
 const query={...filters.emptyFilters,...Object.fromEntries(new URL(link.href,'http://private.test').searchParams)};
 assert.ok(filters.filteredFinishes(seed.products,query).some(row=>row.variant.sku===link.row.variant.sku));
}
const noSport=structuredClone(seed);for(const p of noSport.products)p.styleCategories=p.styleCategories.filter(c=>c!=='Sport');
assert.ok(!shoppingShortcuts(noSport).some(link=>link.key==='sport'));
assert.equal(featuredFinishes(seed.products).length,8);
assert.ok(featuredFinishes(seed.products).every(row=>row.watch.featured&&row.watch.published!==false&&row.variant.active!==false));
assert.equal(collectionFeatures(seed).length,2);
const unpriced=structuredClone(seed.products);for(const p of unpriced)for(const v of p.variants)v.price=null;assert.deepEqual(actualPriceBands(unpriced),[],'No invented price ranges for an unpriced catalogue');
const priced=structuredClone(seed.products[0]);priced.variants=priced.variants.slice(0,6);
for(const [i,v] of priced.variants.entries()){v.price=['0.000','1.250','1.250','3.501','5.000',''][i];v.active=true}
const bands=actualPriceBands([priced]);assert.equal(bands.reduce((count,band)=>count+band.count,0),5);
for(let i=1;i<bands.length;i++)assert.ok(Number(bands[i].min)>Number(bands[i-1].max));
priced.published=false;assert.deepEqual(actualPriceBands([priced]),[]);
const before=JSON.parse(readFileSync('var/titan-redesign/products.json.before','utf8'));
const omitPrices=value=>({...value,products:value.products.map(p=>({...p,variants:p.variants.map(v=>{const copy={...v};delete copy.price;return copy})}))});assert.deepEqual(omitPrices(seed),omitPrices(before),'Preserve IDs, stock, source images and finish assignments; launch prices checked separately');
const manifest=JSON.parse(readFileSync('assets/campaigns/datejust-dm00201-manifest-v1.json','utf8'));
assert.equal(manifest.sku,'DM-002-01');assert.equal(manifest.sourceKey,'aplus-r03-v02');assert.equal(manifest.alteredOpaquePixels,0);
for(const asset of Object.values(manifest.assets)){
 assert.ok(existsSync('web/public'+asset.file));assert.ok(existsSync('web/public'+asset.small));
 const b=asset.watchBounds;assert.ok(b.left>0&&b.top>0&&b.left+b.width<asset.width&&b.top+b.height<asset.height,'Whole watch has even margins');
}
console.log('PASS: six populated shortcuts, curated featured products, exact collection assets, real-price bands, untouched catalogue and approved campaign source.');
