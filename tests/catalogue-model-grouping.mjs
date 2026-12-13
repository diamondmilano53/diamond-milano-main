import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from '../web/node_modules/typescript/lib/typescript.js';
const native=createRequire(new URL('../web/src/lib/catalogue.ts',import.meta.url));
function load(name,overrides={}){
 const module={exports:{}};
 const source=readFileSync(new URL('../web/src/lib/'+name+'.ts',import.meta.url),'utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',compiled)(key=>overrides[key]||native(key),module,module.exports);
 return module.exports;
}
const catalogue=load('catalogue'),filters=load('filters',{'./catalogue':catalogue});
const source=JSON.parse(readFileSync(new URL('../web/src/data/products.json',import.meta.url)));
const approved=JSON.parse(readFileSync(new URL('./fixtures/approved-sku-roster.json',import.meta.url))).filter(v=>v.active);
const rows=filters.filteredFinishes(source.products,filters.emptyFilters),groups=filters.groupModels(rows);
assert.equal(groups.length,28);
assert.equal(rows.length,172);
assert.deepEqual(groups.flat().map(row=>row.variant.sku).sort(),approved.map(row=>row.sku).sort());
for(const group of groups){
 assert.equal(new Set(group.map(row=>row.watch.id)).size,1);
 assert.equal(new Set(group.map(row=>row.watch.slug)).size,1);
 for(const row of group)assert.equal(catalogue.resolveFinish(row.watch,{sku:row.variant.sku}),row.index);
}
for(const query of [{gender:'men'},{gender:'women'},{gender:'unisex'},{brand:'time-me'},{q:'DM-009-07-B'},{sort:'price-asc'},{min:'12',max:'12'}]){
 const rows=filters.filteredFinishes(source.products,{...filters.emptyFilters,...query});
 const groups=filters.groupModels(rows);
 assert.equal(groups.length,new Set(rows.map(row=>row.watch.id)).size);
 assert.deepEqual(groups.flat().map(row=>row.variant.sku).sort(),rows.map(row=>row.variant.sku).sort());
}
const juste=groups.find(group=>group[0].watch.id==='juste'),tonneau=groups.find(group=>group[0].watch.id==='tonneau-sport');
assert.equal(juste.length,19);assert.equal(tonneau.length,19);
assert.ok(juste.some(row=>row.variant.sku==='DM-002-04-B'));
assert.ok(tonneau.some(row=>row.variant.sku==='DM-009-07-B'));
console.log('PASS: 28 canonical model cards, 172 exact finishes, all editions, correct filtered counts and SKU links.');
