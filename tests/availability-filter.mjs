import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from '../web/node_modules/typescript/lib/typescript.js';
const native=createRequire(new URL('../web/src/lib/catalogue.ts',import.meta.url));
function load(name,overrides={}){const module={exports:{}};const source=readFileSync(new URL('../web/src/lib/'+name+'.ts',import.meta.url),'utf8');new Function('require','module','exports',ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(key=>overrides[key]||native(key),module,module.exports);return module.exports;}
const catalogue=load('catalogue'),{filteredFinishes,emptyFilters,shoppingFilters}=load('filters',{'./catalogue':catalogue});
const source=JSON.parse(readFileSync(new URL('../web/src/data/products.json',import.meta.url)));
const watches=structuredClone(source.products.slice(0,2));
for(const watch of watches){delete watch.stockStatus;for(const variant of watch.variants){variant.stock=null;variant.active=true;}}
watches[0].variants[0].stock=3;watches[0].variants[1].stock=0;watches[0].variants[2].stock=0;watches[0].variants[2].active=false;
const query=extra=>filteredFinishes(watches,{...emptyFilters,...extra}).map(row=>row.variant.sku);
assert.deepEqual(query({availability:'in-stock'}),[watches[0].variants[0].sku]);
assert.deepEqual(query({availability:'out-of-stock'}),[watches[0].variants[1].sku]);
assert.deepEqual(query({availability:'in-stock',q:watches[0].variants[1].sku}),[]);
assert.equal(shoppingFilters({...emptyFilters,availability:'unknown'}).availability,'');
watches[0].stockStatus='OUT_OF_STOCK';
assert.deepEqual(query({availability:'in-stock'}),[],'Model-level unavailable status overrides a positive finish count.');
watches[1].stockStatus='IN_STOCK';
assert.deepEqual(query({availability:'in-stock'}),watches[1].variants.map(v=>v.sku),'Explicit model stock status supports null quantity; unknown status does not.');
assert.equal(filteredFinishes(source.products,emptyFilters).length,172);
console.log('PASS availability combines with exact SKU and real stock signals, excludes inactive finishes and preserves the 172-finish default.');
