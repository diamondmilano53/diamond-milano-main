import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import ts from '../web/node_modules/typescript/lib/typescript.js';
import {publicImageKey} from '../web/media-routing.mjs';
const root=path.resolve('web/src'),nativeRequire=createRequire(import.meta.url),cache=new Map();
function load(file){
 if(file.endsWith('.json'))return JSON.parse(readFileSync(file));
 if(cache.has(file))return cache.get(file).exports;
 const module={exports:{}};cache.set(file,module);
 const require=id=>{if(!id.startsWith('.')&&!id.startsWith('@/'))return nativeRequire(id);let target=id.startsWith('@/')?path.join(root,id.slice(2)):path.resolve(path.dirname(file),id);if(!existsSync(target))target+='.ts';return load(target)};
 const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,resolveJsonModule:true}}).outputText;
 runInNewContext(code,{module,exports:module.exports,require,URL,console,AbortSignal,process:{env:{}}});return module.exports;
}
const image=load(path.join(root,'lib/catalogue-images.ts')),keys=load(path.join(root,'data/webp-media-keys.json'));
const source=load(path.join(root,'data/products.json')),catalog={products:source.products,images:Object.fromEntries(Object.keys(source.images).map(k=>[k,'/media/'+k])),details:source.details};
const modern=image.modernCatalogueImages(catalog);assert.equal(modern.products,catalog.products);assert.deepEqual(JSON.parse(JSON.stringify(modern.products)),catalog.products);
for(const key of keys){assert.equal(image.modernImageUrl('/media/'+key),'/media/'+key+'.webp');assert.equal(image.modernImageUrl('/media/'+key+'?v=1'),'/media/'+key+'.webp?v=1');assert.equal(image.modernImageUrl('/media/'+key+'.webp'),'/media/'+key+'.webp');const aliases={['/media/'+key]:'catalogue/'+key+'.webp'};assert.equal(publicImageKey('/media/'+key,aliases),publicImageKey('/media/'+key+'.webp',aliases));}
for(const url of ['/media/unknown','/media/uploads/'+'a'.repeat(64)+'.webp','https://external.invalid/24','/catalogue/photo.webp'])assert.equal(image.modernImageUrl(url),url);
assert.equal(publicImageKey('/media/photo.webp',{'/media/photo':'catalogue/photo.jpg'}),undefined);assert.equal(publicImageKey('/catalogue/../secret.webp',{}),undefined);assert.equal(publicImageKey('/media/unknown.webp',{}),undefined);
const search=load(path.join(root,'lib/public-watch-search.ts')).publicWatchSearch;
const sku=source.products.flatMap(p=>p.variants).find(v=>v.active!==false).sku;
const result=search(catalog,{query:sku});assert.equal(result.total,1);assert.equal(result.results[0].sku,sku);assert.equal(result.results[0].price,source.products.flatMap(p=>p.variants).find(v=>v.sku===sku).price??null);assert.ok(result.results[0].url.endsWith('?sku='+sku));assert.ok(search(catalog,{query:sku},true).results[0].url.startsWith('/ar/watches/'));
assert.equal(search({...catalog,products:catalog.products.map(p=>({...p,published:false}))},{query:sku}).total,0);
assert.throws(()=>search(catalog,{query:'x'.repeat(121)}));assert.throws(()=>search(catalog,{query:42}));assert.throws(()=>search(catalog,{query:' '}));
assert.deepEqual(Object.keys(result.results[0]).sort(),['finish','name','price','sku','url']);
const schema=load(path.join(root,'lib/business-schema.ts')).homepageSchema;
for(const ar of[false,true]){const graph=schema(ar,catalog)['@graph'],store=graph.find(n=>[n['@type']].flat().includes('Store')),faq=graph.find(n=>n['@type']==='FAQPage'),page=graph.find(n=>n['@type']==='WebPage');assert.equal(store.openingHoursSpecification[0].dayOfWeek.length,7);assert.equal(store.openingHours,'Mo-Su 00:00-23:59');assert.ok(!('geo'in store));assert.equal(page.datePublished,'2026-12-11');assert.equal(faq.mainEntity.length,6);assert.ok(faq.mainEntity.every(q=>q.name&&q.acceptedAnswer.text));assert.ok(!JSON.stringify(graph).includes('95536453'));}
console.log('PASS: verified WebP aliases preserve records/objects; unknown and non-WebP paths remain unchanged; bounded read-only exact-SKU search excludes hidden products; bilingual FAQ, verified hours and launch date have no guessed coordinates.');
