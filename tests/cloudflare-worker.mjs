import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createContext, SourceTextModule, SyntheticModule} from 'node:vm';

const forwarded = [];
const context = createContext({
  Request, Response, Headers, URL,
  fetch: async (request, options) => {
    forwarded.push({request, options});
    return new Response('backend', {headers:{'Set-Cookie':'session=test; Secure; HttpOnly'}});
  },
});
const next = {fetch: async () => new Response('storefront')};
const aliases = {'/media/watch-one':'catalogue/watch-one.webp'};
const source = await readFile(new URL('../web/worker.mjs', import.meta.url), 'utf8');
const module = new SourceTextModule(source, {context});
await module.link(specifier => new SyntheticModule(['default'], function() {
  this.setExport('default', specifier.endsWith('worker.js') ? next : aliases);
}, {context}));
await module.evaluate();
const worker = module.namespace.default;
const requests = [];
const bucket = {
  async head(key) {requests.push({method:'HEAD',key});return object(false);},
  async get(key) {requests.push({method:'GET',key});return key.endsWith('missing.webp') ? null : object(true);},
};
function object(body) {
  return {size:3,httpEtag:'"abc"',body:body?'img':undefined,
    writeHttpMetadata(headers) {headers.set('Content-Type','image/webp');}};
}
const env = {WATCH_IMAGES:bucket,RETAIL_API_ORIGIN:'https://backend.example.invalid'};
const fetch = (path, init, bindings=env) => worker.fetch(new Request('https://store.example.invalid'+path,init),bindings,{});

assert.equal(await (await fetch('/')).text(),'storefront');
assert.equal(await (await fetch('/media/watch-one')).text(),'img');
assert.equal(requests.at(-1).key,'store/catalogue/watch-one.webp');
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
console.log('Cloudflare image routing, conditional requests, checkout proxy and secure-cookie checks passed.');
