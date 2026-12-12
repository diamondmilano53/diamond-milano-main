// Expected SKU audiences come from the explicit client fixtures and source audit,
// never from the catalogue's current category or gender fields.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from '../web/node_modules/typescript/lib/typescript.js';
const native=createRequire(new URL('../web/src/lib/catalogue.ts',import.meta.url));
function library(file,overrides={}){const module={exports:{}};const source=readFileSync(new URL('../web/src/lib/'+file+'.ts',import.meta.url),'utf8');new Function('require','module','exports',ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(name=>overrides[name]||native(name),module,module.exports);return module.exports;}
export const catalogue=library('catalogue');
export const filters=library('filters',{'./catalogue':catalogue});
const source=JSON.parse(readFileSync(new URL('../web/src/data/products.json',import.meta.url)));
const expected=JSON.parse(readFileSync(new URL('./fixtures/approved-sku-roster.json',import.meta.url)));
const active=expected.filter(row=>row.active),query=(q,extra={})=>filters.filteredFinishes(source.products,{...filters.emptyFilters,q,...extra}).map(row=>row.variant.sku).sort();
const justMen=['01','03','14','14-B','15','16','17'].map(n=>'DM-002-'+n).sort();
const justWomen=['04','04-B','05','05-B','06','07','08','09','10','11','12','13'].map(n=>'DM-002-'+n).sort();
const men=active.filter(r=>r.gender==='men').map(r=>r.sku).sort(),women=active.filter(r=>r.gender==='women').map(r=>r.sku).sort();
for(const word of ['men','mens',"men's",'men’s','رجال','رجالي'])assert.deepEqual(query(word),men,word);
for(const word of ['women','womens',"women's",'women’s','نساء','نسائي'])assert.deepEqual(query(word),women,word);
assert.deepEqual(query("men's JustDate"),justMen);assert.deepEqual(query("women's JustDate"),justWomen);
assert.deepEqual(query('women',{gender:'men'}),[]);assert.equal(filters.searchIntent({...filters.emptyFilters,q:'women',gender:'men'}).conflict,true);
assert.deepEqual(query('DM-002-04'),['DM-002-04']);
assert.deepEqual(query('Time Me blue'),['DM-001-02','DM-001-03']);
assert.equal(query('Sweet Alhambra').length,8);
assert.equal(query('Open-work dial').length,14);
assert.deepEqual(query('DM-002-02'),[]);assert.deepEqual(query('DM-021-05'),[]);
assert.equal(query('',{gender:'review'}).length,active.filter(r=>r.gender==='review').length);assert.deepEqual(query('',{gender:'unisex'}),active.filter(r=>r.gender==='unisex'||r.alsoUnisex).map(r=>r.sku).sort());
const extra=structuredClone(source.products.find(p=>p.id==='juste'));extra.variants=[{sku:'EXPLICIT-UNISEX',gender:'unisex',brand:null,dial:['Test','تجربة'],images:['test'],active:true},{sku:'REVIEW',gender:'review',dial:['Test','تجربة'],images:['test'],active:true}];
assert.deepEqual(filters.filteredFinishes([extra],{...filters.emptyFilters,q:'unisex'}).map(r=>r.variant.sku),['EXPLICIT-UNISEX']);
assert.equal(filters.filteredFinishes([extra],{...filters.emptyFilters,gender:'men'}).length,0);
const time=active.filter(r=>r.brand==='time-me').map(r=>r.sku).sort();
assert.equal(time.length,16);for(let i=1;i<=6;i++)assert.ok(time.includes('DM-001-0'+i));
for(const q of ['Time Me','time-me','تايم مي'])assert.deepEqual(query(q),time);
assert.deepEqual(query('',{brand:'time-me'}),time);assert.deepEqual(query('Time Me',{gender:'men'}),time);
assert.equal(query('Diamond Milano').length,100);assert.equal(query('',{brand:'diamond-milano',gender:'women'}).length,active.filter(r=>r.brand==='diamond-milano'&&r.gender==='women').length);
assert.equal(query('',{min:'1'}).length,172);const unpricedSource=structuredClone(source.products);for(const p of unpricedSource)for(const v of p.variants)v.price=null;assert.equal(filters.hasPricedResults(unpricedSource,filters.emptyFilters),false);assert.equal(filters.hasPricedResults(source.products,filters.emptyFilters),source.products.some(p=>p.published!==false&&p.variants.some(v=>v.active!==false&&v.price!=null)));
extra.variants[0].price='12.000';assert.equal(filters.hasPricedResults([extra],filters.emptyFilters),true);assert.equal(filters.filteredFinishes([extra],{...filters.emptyFilters,min:'13'}).length,0);
const routes=new Set();
for(const row of active){
 const watch=source.products.find(p=>p.id===row.modelId),index=watch.variants.findIndex(v=>v.sku===row.sku),variant=watch.variants[index];
 assert.equal(variant.images[0],row.hero,row.sku+' image');assert.equal(variant.gender,row.gender,row.sku+' audience');assert.equal(variant.brand,row.brand,row.sku+' brand');
 const href=catalogue.finishHref(watch,index);assert.ok(!routes.has(href),'duplicate route '+href);routes.add(href);
 assert.equal(catalogue.resolveFinish(watch,{sku:row.sku}),index);assert.equal(catalogue.resolveFinish(watch,{variant:String(row.legacyIndex)}),index);
 const reordered={...watch,variants:[...watch.variants].reverse()};assert.equal(reordered.variants[catalogue.resolveFinish(reordered,{variant:String(row.legacyIndex)})].sku,row.sku);
 if(row.modelId==='juste')assert.equal(catalogue.productTitle(watch,variant),row.gender==='men'?'Datejust':'Lady-Datejust');
}
for(const sku of ['DM-009-07','DM-009-07-B','DM-009-12','DM-009-12-B'])assert.equal(active.filter(row=>row.sku===sku).length,1);
const lookalikes=active.filter(row=>['DM-009-07','DM-009-07-B','DM-009-12','DM-009-12-B'].includes(row.sku));assert.equal(new Set(lookalikes.map(r=>r.hero)).size,4);
console.log('PASS: independent SKU fixtures; audience/brand words, conflicts, REVIEW/Unisex, inactive slots, owner-entered prices, 172 unique SKU routes, frozen legacy links, images and DM-009 designs.');
const matchedRows=filters.filteredFinishes(source.products,filters.emptyFilters);
const groupedRows=catalogue.groupFinishes(matchedRows);
assert.deepEqual(groupedRows.flat().map(r=>r.variant.sku).sort(),active.map(r=>r.sku).sort());
for(const group of groupedRows){
  assert.equal(new Set(group.map(r=>JSON.stringify([r.watch.id,r.variant.gender,r.variant.brand,r.variant.edition?.[0]]))).size,1);
  if(group.some(r=>r.watch.sku==='DM-009'))assert.equal(group.length,1);
}
const blue=filters.filteredFinishes(source.products,{...filters.emptyFilters,q:'Time Me blue'});
assert.deepEqual(catalogue.groupFinishes(blue).flat().map(r=>r.variant.sku).sort(),['DM-001-02','DM-001-03']);
assert.equal(catalogue.subtotalLabel([{quantity:3,price:'1.235'},{quantity:2,price:'0.100'}],false),'KWD 3.905');
assert.equal(catalogue.subtotalLabel([{quantity:3,price:'1.235'},{quantity:1,price:null}],false),'To confirm');
assert.equal(catalogue.subtotalLabel([{quantity:1,price:'0.000'}],true),'KWD 0.000');
console.log('PASS: exact finish coverage across grouped cards, edition and brand boundaries, selected-finishes search and KWD subtotals.');
const namedWatch=source.products.find(p=>p.id==='juste'),serena=namedWatch.variants.find(v=>v.sku==='DM-002-04');
assert.equal(catalogue.productTitle(namedWatch,serena),'Lady-Datejust');
assert.equal(catalogue.productTitle(namedWatch,{...serena,gender:'men'}),'Lady-Datejust');
assert.equal(catalogue.productTitle({...namedWatch,name:'Owner custom model'},serena),'Owner custom model');
assert.equal(query('Serena').length,12);
assert.equal(query('Portico').length,7);
assert.equal(query('فيوري').length,8);
const namedApiSource=structuredClone(source.products);
for(const watch of namedApiSource)watch.name=catalogue.productTitle(watch,watch.variants[0]);
assert.equal(filters.filteredFinishes(namedApiSource,{...filters.emptyFilters,q:'Sweet Alhambra'}).length,8);
console.log('PASS: model names, owner name overrides, stable design names after gender changes, new and legacy searches.');
const ownerMenGroups=['DM-001','DM-004','DM-006','DM-007','DM-012','DM-016','DM-018','DM-022','DM-026','DM-027','DM-028'];
const ownerWomenGroups=['DM-003','DM-005','DM-008','DM-010','DM-011','DM-013','DM-014','DM-015','DM-017','DM-019','DM-020','DM-021','DM-023','DM-024','DM-025'];
for(const family of ownerMenGroups)assert.ok(active.filter(r=>r.sku.startsWith(family+'-')).every(r=>r.gender==='men'),family);
for(const family of ownerWomenGroups)assert.ok(active.filter(r=>r.sku.startsWith(family+'-')).every(r=>r.gender==='women'),family);
assert.equal(men.length,82);assert.equal(women.length,90);assert.equal(query('unisex').length,20);assert.equal(query('',{gender:'review'}).length,0);
for(const row of active.filter(r=>r.sku.startsWith('DM-009-'))){
 const female=['DM-009-01','DM-009-04'].includes(row.sku);
 assert.equal(row.gender,female?'women':'men');
 assert.equal(Boolean(row.alsoUnisex),!female);
}
assert.equal(query('unisex',{gender:'men'}).length,17);
assert.equal(query('unisex',{gender:'women'}).length,3);
assert.equal(query('women unisex').length,3);
assert.equal(query('men unisex').length,17);
assert.deepEqual(query('women',{gender:'men'}),[]);
console.log('PASS: owner comment groups, both exact DM-009 exceptions, 20 explicit Unisex placements and combined audience searches.');

const approvedNames=JSON.parse(readFileSync(new URL('../web/src/data/watch-display-names.json',import.meta.url)));
assert.equal(Object.keys(approvedNames).length,28);
assert.ok(Object.values(approvedNames).every(row=>row.nameApproval?.status==='APPROVED'));
assert.equal(Object.values(approvedNames).filter(row=>row.reference?.status==='REVIEW').length,12,'Name approval preserves unresolved design-reference evidence');
console.log('PASS: all 28 displayed model names approved; independent brand/reference evidence retained.');
