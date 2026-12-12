// Loopback-only test storefront + evidence sheet. No hosting provider credentials.
import http from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {startNextTestServer} from '../tests/next-server.mjs';
const preview=await startNextTestServer(),root=new URL('../',import.meta.url);
const catalog=JSON.parse(await readFile(new URL('web/src/data/products.json',root),'utf8'));
const review=http.createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  let file,type;
  if(path==='/'){file='output/catalogue-review/index.html';type='text/html; charset=utf-8';}
  else if(path==='/audit.csv'){file='output/catalogue-review/active-sku-audit.csv';type='text/csv; charset=utf-8';}
  else if(path.startsWith('/image/')){file=catalog.images[decodeURIComponent(path.slice(7))]?.file;type='image/webp';}
  if(!file){res.writeHead(404);return res.end();}
  const bytes=await readFile(new URL(file,root));res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>review.listen(0,'127.0.0.1',resolve));
const links={store:preview.base,review:'http://127.0.0.1:'+review.address().port,api:preview.api,testMode:true};
await writeFile(new URL('var/catalogue-review/private-preview.json',root),JSON.stringify(links,null,2));
console.log(JSON.stringify(links));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{review.close();await preview.stop();process.exit()});
