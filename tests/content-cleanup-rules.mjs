import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {catalogue,filters} from './catalogue-rules.mjs';
import {readiness} from '../scripts/content-readiness.mjs';
const require=createRequire(import.meta.url),read=file=>JSON.parse(readFileSync(file,'utf8'));
const source=read('web/src/data/products.json'),report=readiness(source);
assert.equal(report.summary.finishes,172);assert.equal(report.summary.models,28);
assert.equal(report.summary.missingTechnicalFacts,1720);assert.equal(report.summary.verifiedTechnicalFacts,0);
assert.equal(new Set(report.rows.map(row=>row.configurationId)).size,172);
assert.ok(report.rows.every(row=>row.missingFacts.length===10&&row.sourceFiles.length>=1));
assert.equal(report.summary.newVerifiedAnglesAdded,0);

if(existsSync('var/content-cleanup/catalogue-before.json')){
 const clean=input=>structuredClone(input).products.map(product=>{
  delete product.description;delete product.specs.movement;
  for(const variant of product.variants){delete variant.price;delete variant.specifications;if(variant.aplus)delete variant.aplus.description}
  return product;
 });
 const before=read('var/content-cleanup/catalogue-before.json');
 assert.deepEqual(clean(source),clean(before),'Preserve IDs, variant order, stock, audiences, links, image IDs and other presentation data');
 assert.deepEqual(source.images,before.images);assert.deepEqual(source.details,before.details);
 assert.deepEqual(read('web/src/data/watch-display-names.json'),read('var/content-cleanup/names-before.json'));
}
const words=['photographed finish','photographed dial finishes','supplied product photographs','supplied design and finish','no shipping promise is assumed','confirm with store','material to confirm','size to confirm','replay logo reveal'];
for(const arabic of [false,true]){
 const stories=source.products.map(watch=>catalogue.modelStory(watch,arabic));
 assert.equal(new Set(stories).size,28,'Every magazine story is model-specific');
 for(const watch of source.products){
  assert.ok(!words.some(word=>catalogue.editorialText(watch.description,arabic).toLowerCase().includes(word)));
  for(const variant of watch.variants)if(variant.active!==false){
   assert.equal(catalogue.missingSpecifications(variant).length,10);
   assert.equal(catalogue.specificationRows(variant,arabic).length,0);
   if(variant.aplus?.description)assert.ok(!words.some(word=>catalogue.editorialText(variant.aplus.description,arabic).toLowerCase().includes(word)));
  }
 }
 for(const text of stories)assert.ok(!words.some(word=>text.toLowerCase().includes(word)));
}
assert.equal(catalogue.finishCount(1),'1 finish');assert.equal(catalogue.finishCount(2),'2 finishes');
assert.equal(catalogue.finishCount(1,true),'لون واحد');assert.equal(catalogue.finishCount(2,true),'لونان');
assert.ok(catalogue.finishCount(3,true).includes('ألوان'));assert.equal(catalogue.modelCount(2,true),'طرازان');
assert.equal(catalogue.attributeLabel('Bracelet',true),'سوار بوصلات');
assert.deepEqual(filters.shoppingFilters({...filters.emptyFilters,movement:'To confirm',material:'Material to confirm',size:'Size to confirm',gender:'review'}),filters.emptyFilters);

const sample=structuredClone(source.products.find(p=>p.id==='timeme'));
sample.specs.movement='Automatic';sample.specs.strapMaterial='Unverified material';
sample.variants=sample.variants.slice(0,3);
sample.variants[0].specifications={movement:['Quartz','كوارتز'],caseDimensions:['28 × 35 mm','28 × 35 مم'],strapMaterial:['Supplier-verified material','خامة مؤكدة']};
sample.variants[1].specifications={movement:['Automatic','أوتوماتيكية']};
const query=values=>filters.filteredFinishes([sample],{...filters.emptyFilters,...values}).map(row=>row.variant.sku);
assert.deepEqual(query({movement:'Quartz'}),[sample.variants[0].sku]);
assert.deepEqual(query({movement:'Automatic'}),[sample.variants[1].sku]);
assert.deepEqual(query({size:'28 × 35 mm'}),[sample.variants[0].sku]);
assert.deepEqual(query({material:'Supplier-verified material'}),[sample.variants[0].sku]);
assert.deepEqual(query({material:'Unverified material'}),[]);

await mkdir('output/content-cleanup',{recursive:true});
const auditWords=[...words,'Studio view','Illustrative image'];
const inventory={visibleCopy:{source:'Browser DOM validation',file:'validation.json'},imageAltText:{source:'Browser DOM validation',file:'validation.json'},accessibleControlLabels:{source:'Browser DOM validation',file:'validation.json'},
 productNames:source.products.map(watch=>({model:watch.sku,names:[...new Set(watch.variants.filter(v=>v.active!==false).map(variant=>catalogue.productTitle(watch,variant)))]})),
 assetFilenames:Object.entries(source.images).map(([id,image])=>({id,path:image.file,sourceFilename:image.sourceName||'',matchedWords:auditWords.filter(word=>image.file.toLowerCase().includes(word.toLowerCase()))})),
 retained:'Approved model names, SKUs, working asset paths, useful image controls, studio/styling disclosures and genuine product references. Old strings in copy-revision keys and the unresolved-input sanitizer are not rendered copy.',
 legacySource:'The src/ directory is the retired static build; the current deployment and preview run web/ Next.js with API/media/admin rewrites only. It was searched and kept separate from active public copy.'};
await writeFile('output/content-cleanup/copy-surfaces.json',JSON.stringify(inventory,null,2)+'\n');
console.log('PASS content cleanup: 172 independent configurations, 1,720 unresolved facts, 28 bilingual stories, verified-only variant filters, localisation, and preserved identities/images; launch prices checked separately.');
