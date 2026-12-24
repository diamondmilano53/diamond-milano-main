import next from './.open-next/worker.js';
import aliases from './.open-next/media-aliases.json';
import {publicImageKey} from './media-routing.mjs';
import {timingSafeEqual} from 'node:crypto';
import {translationRequest} from './translation-worker.mjs';
import {isStorefrontDocument,storefrontRecoveryResponse} from './storefront-recovery.mjs';
import {publishedCatalogueResponse,publishCatalogueResponse} from './catalogue-snapshot.mjs';

async function mediaService(request, env) {
  if (!env.R2_GATEWAY_SECRET) return new Response(null,{status:503});
  const expected = new TextEncoder().encode('Bearer '+env.R2_GATEWAY_SECRET);
  const supplied = new TextEncoder().encode(request.headers.get('Authorization') || '');
  if (expected.length !== supplied.length || !timingSafeEqual(expected,supplied)) return new Response(null,{status:403});
  const url = new URL(request.url);
  const route = url.pathname.slice('/__media/'.length);
  if (route === 'list' && request.method === 'GET') {
    const page = await env.WATCH_IMAGES.list({prefix:'store/',cursor:url.searchParams.get('cursor') || undefined,limit:1000});
    return Response.json({objects:page.objects.map(o=>({key:o.key,etag:o.httpEtag})),cursor:page.truncated?page.cursor:undefined},
      {headers:{'Cache-Control':'private,no-store'}});
  }
  if (!route.startsWith('object/')) return new Response(null,{status:404});
  const key = route.slice('object/'.length);
  const upload = /^media\/uploads\/[a-f0-9]{64}\.webp$/.test(key);
  const original = /^private\/media-originals\/[a-f0-9]{64}\.(?:jpeg|png|webp)$/.test(key);
  const approved = /^store\/(?:catalogue|editorial)\/[a-zA-Z0-9_-]+\.webp$/.test(key) ||
    ['store/brand.svg','store/hero.jpg','store/hero-studio-v2.webp'].includes(key);
  if (!upload && !approved && !original) return new Response(null,{status:404});
  if ((upload || original) && request.method === 'DELETE') {
    await env.WATCH_IMAGES.delete(key);
    return new Response(null,{status:204});
  }
  if(original && request.method === 'GET') {
    const object=await env.WATCH_IMAGES.get(key);if(!object)return new Response(null,{status:404});
    return new Response(object.body,{headers:{'Content-Type':key.endsWith('.jpeg')?'image/jpeg':key.endsWith('.png')?'image/png':'image/webp','Content-Length':String(object.size),'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
  }
  if (request.method !== 'PUT') return new Response(null,{status:405});
  const maximum=(original?4:8)*1024*1024;
  if (Number(request.headers.get('Content-Length')) > maximum) return new Response(null,{status:413});
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > maximum) return new Response(null,{status:413});
  const type = key.endsWith('.svg')?'image/svg+xml':key.endsWith('.jpg')||key.endsWith('.jpeg')?'image/jpeg':key.endsWith('.png')?'image/png':'image/webp';
  await env.WATCH_IMAGES.put(key,bytes,{httpMetadata:{contentType:type}});
  return new Response(null,{status:204});
}


async function imageResponse(request, bucket, key) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}});
  const object = request.method === 'HEAD' ? await bucket.head(key) : await bucket.get(key);
  if (!object) return new Response(null, {status:404});
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', /^store\/catalogue\/view-[a-f0-9]{16}-\d+\.webp$/.test(key)
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=300, must-revalidate');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (request.headers.get('If-None-Match') === object.httpEtag) return new Response(null, {status:304, headers});
  headers.set('Content-Length', String(object.size));
  return new Response(object.body ?? null, {headers});
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if(url.pathname==='/__catalogue/publish')return publishCatalogueResponse(request,env);
    if (url.pathname === '/__translate') return translationRequest(request,env);
    if (url.pathname.startsWith('/__media/')) return mediaService(request,env);
    const key = publicImageKey(url.pathname,aliases);
    if (key) return imageResponse(request, env.WATCH_IMAGES, key);
    if(['/api/storefront/catalogue','/api/storefront/catalogue.js'].includes(url.pathname)&&['GET','HEAD'].includes(request.method)){
      const published=await publishedCatalogueResponse(request,env.WATCH_IMAGES);
      if(published)return published;
    }
    if (/^\/(?:api|admin|media)(?:\/|$)/.test(url.pathname)) {
      if (!env.RETAIL_API_ORIGIN) return new Response('Store connection is being configured.', {status:503});
      const origin = new URL(env.RETAIL_API_ORIGIN);
      origin.pathname = url.pathname;
      origin.search = url.search;
      const upstream = new Request(origin, request);
      upstream.headers.delete('host');
      return fetch(upstream, {redirect:'manual', cache:'no-store'});
    }
    try {
      const response=await next.fetch(request, env, ctx);
      return response.status>=500&&isStorefrontDocument(request)?storefrontRecoveryResponse(request):response;
    } catch(error) {
      if(isStorefrontDocument(request))return storefrontRecoveryResponse(request);
      throw error;
    }
  },
};

export default worker;
