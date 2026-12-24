import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import ts from '../web/node_modules/typescript/lib/typescript.js';
const require=createRequire(import.meta.url),sharp=require('../api/node_modules/sharp');
const source=JSON.parse(await readFile('web/src/data/products.json','utf8')),manifest=JSON.parse(await readFile('web/src/data/display-photos.json','utf8'));
const module={exports:{}};runInNewContext(ts.transpileModule(await readFile('web/src/lib/display-photos.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{module,exports:module.exports,require:()=>manifest});
const {displayPhoto}=module.exports;
for(const src of ['/media/unknown.webp','/media/uploads/'+'a'.repeat(64)+'.webp','https://other.invalid/catalogue/watch.webp','/media/aplus-r01-v04.webp?v=updated'])assert.equal(displayPhoto(src).src,src);
let checked=0,originalBytes=0,previewBytes=0;
for(const [key,image]of Object.entries(source.images)){
 const file=image.file.split(/[\\/]/).at(-1),sizes=manifest.images[file];assert.equal(manifest.aliases[key],file);assert.ok(sizes.length);
 const result=displayPhoto('/media/'+key+'.webp');assert.equal(result.src,displayPhoto('/media/'+key).src);assert.equal(result.srcSet,displayPhoto('/catalogue/'+file).srcSet);
 const originalPath='web/public/catalogue/'+file,smallPath='web/public'+sizes[0].src;
 const [original,small]=await Promise.all([sharp(originalPath).resize(24,24,{fit:'fill'}).removeAlpha().raw().toBuffer(),sharp(smallPath).resize(24,24,{fit:'fill'}).removeAlpha().raw().toBuffer()]);
 let error=0;for(let n=0;n<original.length;n++)error+=Math.abs(original[n]-small[n]);assert.ok(error/original.length<12,'Preview no longer matches source photograph: '+key);
 const meta=await sharp(smallPath).metadata();assert.equal(meta.width,sizes[0].width);const before=(await stat(originalPath)).size,after=(await stat(smallPath)).size;
 if(before>500000)assert.ok(after<before/2,'Oversized display preview: '+key);originalBytes+=before;previewBytes+=after;checked++;
}
console.log(JSON.stringify({exactSourcePhotosChecked:checked,originalBytes,smallDisplayBytes:previewBytes,reduction:((1-previewBytes/originalBytes)*100).toFixed(1)+'%',unknownAndVersionedPhotosUnchanged:true}));
