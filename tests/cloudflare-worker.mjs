import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createContext, SourceTextModule, SyntheticModule} from 'node:vm';
import {timingSafeEqual} from 'node:crypto';
import {publicImageKey} from '../web/media-routing.mjs';

const forwarded = [];
const context = createContext({
  Request, Response, Headers, URL, TextEncoder,TextDecoder,crypto:globalThis.crypto,
  fetch: async (request, options) => {
    forwarded.push({request, options});
    return Response.json({ok:true}, {headers:{'Set-Cookie':'session=test; Secure; HttpOnly'}});
  },
});
const next = {fetch: async () => new Response('storefront')};
const aliases = {'/media/watch-one':'catalogue/watch-one.webp'};
const source = await readFile(new URL('../web/worker.mjs', import.meta.url), 'utf8');
const module = new SourceTextModule(source, {context});
const translationModule=new SourceTextModule(await readFile(new URL('../web/translation-worker.mjs',import.meta.url),'utf8'),{context});
const recoveryModule=new SourceTextModule(await readFile(new URL('../web/storefront-recovery.mjs',import.meta.url),'utf8'),{context});
const snapshotModule=new SourceTextModule(await readFile(new URL('../web/catalogue-snapshot.mjs',import.meta.url),'utf8'),{context});
const connectionModule=new SourceTextModule(await readFile(new URL('../web/api-connection.mjs',import.meta.url),'utf8'),{context});
await connectionModule.link(()=>{throw Error('API proxy must have no remote dependencies')});
await snapshotModule.link(()=>new SyntheticModule(['timingSafeEqual'],function(){this.setExport('timingSafeEqual',timingSafeEqual);},{context}));
await recoveryModule.link(()=>{throw Error('Recovery must have no remote dependencies')});
await translationModule.link(()=>new SyntheticModule(['timingSafeEqual'],function(){this.setExport('timingSafeEqual',timingSafeEqual);},{context}));
await module.link(specifier => specifier.endsWith('api-connection.mjs')?connectionModule:specifier.endsWith('catalogue-snapshot.mjs')?snapshotModule:specifier.endsWith('storefront-recovery.mjs')?recoveryModule:specifier.endsWith('media-routing.mjs') ? new SyntheticModule(['publicImageKey'],function(){this.setExport('publicImageKey',publicImageKey);},{context}) : specifier.endsWith('translation-worker.mjs') ? translationModule : specifier === 'node:crypto' ? new SyntheticModule(['timingSafeEqual'],function() {
  this.setExport('timingSafeEqual',timingSafeEqual);
},{context}) : new SyntheticModule(['default'], function() {
  this.setExport('default', specifier.endsWith('worker.js') ? next : aliases);
}, {context}));
await module.evaluate();
const worker = module.namespace.default;
const requests = [];
const bucket = {
  async list() {return {objects:[{key:'store/image.webp',httpEtag:'"image"'}],truncated:false};},
  async put(key,bytes,options) {requests.push({method:'PUT',key,bytes,options});},
  async delete(key) {requests.push({method:'DELETE',key});},
  async head(key) {requests.push({method:'HEAD',key});return object(false);},
  async get(key) {requests.push({method:'GET',key});return key.endsWith('missing.webp')||key==='private/storefront/catalogue-v1.json' ? null : object(true);},
};
function object(body) {
  return {size:3,httpEtag:'"abc"',body:body?'img':undefined,
    writeHttpMetadata(headers) {headers.set('Content-Type','image/webp');}};
}
const env = {WATCH_IMAGES:bucket,RETAIL_API_ORIGIN:'https://backend.example.invalid',R2_GATEWAY_SECRET:'private-test-secret'};
const fetch = (path, init, bindings=env) => worker.fetch(new Request('https://store.example.invalid'+path,init),bindings,{});

assert.equal(await (await fetch('/')).text(),'storefront');
const normalNext=next.fetch;
next.fetch=async()=>new Response('upstream render failure',{status:500});
const connecting=await fetch('/watches/justdate?sku=DM-002-01');
assert.equal(connecting.status,503);assert.equal(connecting.headers.get('Retry-After'),'5');assert.match(connecting.headers.get('Cache-Control'),/no-store/);
assert.match(connecting.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);assert.match(await connecting.text(),/Opening the collection/);
assert.match(await(await fetch('/ar/watches/justdate?sku=DM-002-04')).text(),/dir="rtl"/);
assert.equal(await(await fetch('/watches/justdate',{headers:{RSC:'1'}})).text(),'upstream render failure');
assert.equal(await(await fetch('/_next/static/script.js')).text(),'upstream render failure');
assert.equal(await(await fetch('/watches/justdate',{method:'POST',body:'unchanged'})).text(),'upstream render failure');
assert.equal((await fetch('/api/health')).status,200);
next.fetch=async()=>{throw Error('Origin unreachable')};assert.equal((await fetch('/')).status,503);
next.fetch=normalNext;
console.log('Uncached public document recovery, Arabic RTL, RSC/static bypass and API/write preservation passed.');
assert.equal(await (await fetch('/media/watch-one')).text(),'img');
assert.equal(requests.at(-1).key,'store/catalogue/watch-one.webp');
assert.equal((await fetch('/catalogue/view-'+'a'.repeat(16)+'-480.webp')).headers.get('Cache-Control'),'public, max-age=31536000, immutable');
assert.equal((await fetch('/media/watch-one')).headers.get('Cache-Control'),'public, max-age=300, must-revalidate');
assert.equal((await fetch('/catalogue/missing.webp')).status,404);
assert.equal((await fetch('/catalogue/watch-one.webp',{method:'POST'})).status,405);
assert.equal((await fetch('/media/watch-one',{headers:{'If-None-Match':'"abc"'}})).status,304);
const head = await fetch('/editorial/model-one.webp',{method:'HEAD'});
assert.equal(await head.text(),'');
assert.equal(head.headers.get('Content-Length'),'3');
assert.equal(requests.at(-1).method,'HEAD');
const upload = '/media/uploads/'+'a'.repeat(64)+'.webp';
assert.equal((await fetch(upload)).headers.get('X-Content-Type-Options'),'nosniff');
assert.equal(requests.at(-1).key,upload.slice(1));
const response = await fetch('/api/storefront/orders?view=mine',{
  method:'POST',headers:{Cookie:'session=test',Origin:'https://store.example.invalid','X-CSRF-Token':'csrf'},
  body:'order details',
});
const proxy = forwarded.at(-1);
assert.equal(proxy.request.url,'https://backend.example.invalid/api/storefront/orders?view=mine');
assert.equal(proxy.request.headers.get('Cookie'),'session=test');
assert.equal(proxy.request.headers.get('Origin'),'https://store.example.invalid');
assert.equal(proxy.request.headers.get('X-CSRF-Token'),'csrf');
assert.equal(await proxy.request.text(),'order details');
assert.equal(proxy.options.redirect,'manual');
assert.equal(response.headers.get('Set-Cookie'),'session=test; Secure; HttpOnly');
assert.equal((await fetch('/api/health',undefined,{WATCH_IMAGES:bucket})).status,503);
await fetch('/admin');
assert.equal(forwarded.at(-1).request.url,'https://backend.example.invalid/admin');
const media = '/__media/object/media/uploads/'+'b'.repeat(64)+'.webp';
assert.equal((await fetch(media,{method:'PUT',body:'image'})).status,403);
assert.equal((await fetch('/__media/list')).status,403);
const auth = {Authorization:'Bearer private-test-secret'};
const list = await fetch('/__media/list',{headers:auth});
assert.equal(list.headers.get('Cache-Control'),'private,no-store');
assert.equal((await list.json()).objects[0].key,'store/image.webp');
assert.equal((await fetch(media,{method:'PUT',headers:auth,body:'image'})).status,204);
assert.equal(requests.at(-1).method,'PUT');
assert.equal(requests.at(-1).options.httpMetadata.contentType,'image/webp');
assert.equal((await fetch(media,{method:'DELETE',headers:auth})).status,204);
assert.equal(requests.at(-1).method,'DELETE');
assert.equal((await fetch('/__media/object/store/brand.svg',{method:'DELETE',headers:auth})).status,405);
assert.equal((await fetch('/__media/object/private/customer.json',{method:'PUT',headers:auth,body:'data'})).status,404);
assert.equal((await fetch(media,{method:'PUT',headers:auth,body:''})).status,413);
assert.equal((await fetch(media,{method:'PUT',headers:{...auth,'Content-Length':String(9*1024*1024)},body:'image'})).status,413);
const original='/__media/object/private/media-originals/'+'c'.repeat(64)+'.png';
assert.equal((await fetch(original,{method:'PUT',body:'png'})).status,403);
assert.equal((await fetch(original,{method:'GET'})).status,403);
assert.equal((await fetch(original,{method:'PUT',headers:auth,body:'png'})).status,204);
assert.equal(requests.at(-1).key,'private/media-originals/'+'c'.repeat(64)+'.png');
assert.equal(requests.at(-1).options.httpMetadata.contentType,'image/png');
const sourceDownload=await fetch(original,{headers:auth});assert.equal(sourceDownload.status,200);assert.equal(sourceDownload.headers.get('Cache-Control'),'private,no-store');assert.equal(sourceDownload.headers.get('Content-Type'),'image/png');
assert.equal((await fetch(original,{method:'PUT',headers:{...auth,'Content-Length':String(4*1024*1024+1)},body:'png'})).status,413);
assert.equal((await fetch(original,{method:'DELETE',headers:auth})).status,204);
assert.equal((await fetch(original.replace('.png','.svg'),{method:'PUT',headers:auth,body:'svg'})).status,404);
const beforePublicRead=requests.length;assert.equal(await(await fetch('/private/media-originals/'+'c'.repeat(64)+'.png')).text(),'storefront');assert.equal(requests.length,beforePublicRead);
console.log('Cloudflare image routing, conditional requests, checkout proxy and secure-cookie checks passed.');
assert.equal((await fetch('/__translate',{method:'POST',body:'{}'})).status,403);
assert.equal((await fetch('/__translate',{method:'POST',headers:auth,body:JSON.stringify({texts:['Blue']})})).status,503);
let inferenceCalls=0;
const aiEnv={...env,AI:{run:async(model,body)=>{inferenceCalls++;assert.equal(model,'@cf/meta/llama-3.3-70b-instruct-fp8-fast');assert.equal(body.temperature,0);assert.equal(body.response_format.type,'json_object');return {response:JSON.stringify({arabic:'ساعة زرقاء'})};}}};
const translated=await fetch('/__translate',{method:'POST',headers:auth,body:JSON.stringify({texts:['A blue watch']})},aiEnv);assert.equal(translated.status,200);assert.deepEqual((await translated.json()).translations,['ساعة زرقاء']);assert.match(translated.headers.get('Cache-Control'),/no-store/);
assert.equal((await fetch('/__translate',{method:'POST',headers:auth,body:JSON.stringify({texts:['x'.repeat(1201)]})},aiEnv)).status,400);assert.equal(inferenceCalls,1);
console.log('Authenticated Arabic translation gateway, validation and unavailable-provider checks passed.');
