import next from './.open-next/worker.js';
import aliases from './.open-next/media-aliases.json';

function imageKey(pathname) {
  if (Object.hasOwn(aliases, pathname)) return 'store/' + aliases[pathname];
  if (/^\/(?:catalogue|editorial)\/[a-zA-Z0-9_-]+\.webp$/.test(pathname) ||
      ['/hero.jpg', '/hero-studio-v2.webp', '/brand.svg'].includes(pathname)) return 'store' + pathname;
  if (/^\/media\/uploads\/[a-f0-9]{64}\.webp$/.test(pathname)) return pathname.slice(1);
}

async function imageResponse(request, bucket, key) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}});
  const object = request.method === 'HEAD' ? await bucket.head(key) : await bucket.get(key);
  if (!object) return new Response(null, {status:404});
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (request.headers.get('If-None-Match') === object.httpEtag) return new Response(null, {status:304, headers});
  headers.set('Content-Length', String(object.size));
  return new Response(object.body ?? null, {headers});
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const key = imageKey(url.pathname);
    if (key) return imageResponse(request, env.WATCH_IMAGES, key);
    if (/^\/(?:api|admin|media)(?:\/|$)/.test(url.pathname)) {
      if (!env.RETAIL_API_ORIGIN) return new Response('Store connection is being configured.', {status:503});
      const origin = new URL(env.RETAIL_API_ORIGIN);
      origin.pathname = url.pathname;
      origin.search = url.search;
      const upstream = new Request(origin, request);
      upstream.headers.delete('host');
      return fetch(upstream, {redirect:'manual', cache:'no-store'});
    }
    return next.fetch(request, env, ctx);
  },
};

export default worker;
