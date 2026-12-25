// JSON storefront endpoints must not leak a hosting startup/error document to clients.
const jsonEndpoint=path=>/^\/api\/(?:storefront\/(?:auth\/(?:login|session)|admin\/login|orders)|auth\/(?:register|login|logout)|account\/(?:me|profile|orders|sign-in))$/.test(path);
const unavailable=()=>Response.json({error:{code:'STORE_UNAVAILABLE',message:'The store connection is temporarily unavailable. Please try again in a moment.'}},{status:503,headers:{'Cache-Control':'private,no-store','Retry-After':'5','X-Content-Type-Options':'nosniff'}});
export async function proxyStoreRequest(request,origin,fetcher=fetch){
 const target=new URL(origin),url=new URL(request.url);target.pathname=url.pathname;target.search=url.search;
 const upstream=new Request(target,request);upstream.headers.delete('host');
 const expectsJson=jsonEndpoint(url.pathname);
 try{
  const response=await fetcher(upstream,{redirect:'manual',cache:'no-store'});
  if(expectsJson&&!/^application\/(?:[\w.+-]+\+)?json(?:\s*;|$)/i.test(response.headers.get('Content-Type')||''))return unavailable();
  return response;
 }catch(error){if(expectsJson)return unavailable();throw error}
}
