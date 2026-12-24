process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');
const publisher=require('../src/services/storefront-publication');
let token,cookie,csrf,watch,bucket,publishResponse,snapshotKey,unavailable=false;
const originalFetch=global.fetch;
const owner=(method,path,body)=>request(app)[method]('/api/storefront/admin'+path).set('Origin','http://localhost:5173').set('Cookie',cookie).set('X-CSRF-Token',csrf).send(body);
const current=async()=>(await(await bucket.get(snapshotKey)).json()).catalogue;
before(async()=>{
 token=await setup();await require('../scripts/import-diamond.cjs').importCatalogue();
 const login=await request(app).post('/api/storefront/admin/login').set('Origin','http://localhost:5173').send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});cookie=login.headers['set-cookie'][0].split(';')[0];csrf=login.body.csrf;
 watch=structuredClone((await owner('get','/products')).body.products.find(p=>p.id==='fleur'));watch.variants[0].price='12.000';watch.variants[0].stock=100;assert.equal((await owner('post','/products',watch)).status,200);
 ({publishCatalogueResponse:publishResponse,catalogueSnapshotKey:snapshotKey}=await import('../../web/catalogue-snapshot.mjs'));bucket=(await import('../../tests/helpers/memory-bucket.mjs')).memoryBucket();
 Object.assign(process.env,{MEDIA_PROVIDER:'r2',FRONTEND_URL:'https://publication.example.invalid',R2_GATEWAY_SECRET:'synthetic-publication-service-secret-0123456789'});
 global.fetch=async(url,options)=>{assert.equal(String(url),'https://publication.example.invalid/__catalogue/publish');if(unavailable)return new Response(null,{status:503});return publishResponse(new Request(url,options),{WATCH_IMAGES:bucket,R2_GATEWAY_SECRET:process.env.R2_GATEWAY_SECRET})};
});
after(async()=>{process.env.MEDIA_PROVIDER='mock';global.fetch=originalFetch;await db.pool.end()});
test('a durable public-only catalogue can be published independently of customer records',async()=>{
 for(const path of ['/api/storefront/admin/control/catalogue-workspace/models/1/skus/2','/api/storefront/admin/control/content','/api/storefront/admin/native/products/1/inventory','/api/storefront/admin/orders/TEST-1'])assert.equal(publisher.affectsPublicCatalogue(path),true);
 for(const path of ['/api/storefront/orders','/api/cart/quote','/api/storefront/admin/control/publication','/api/storefront/admin/login'])assert.equal(publisher.affectsPublicCatalogue(path),false);
 const result=await publisher.publish();assert.equal(result.published,true);const data=await current();assert.ok(data.products.length);assert.equal(data.products.find(p=>p.id===watch.id).variants[0].price,'12.000');assert.ok(!JSON.stringify(data).includes('inventoryQuantity'));
 const record=(await db.query("SELECT value FROM store_settings WHERE key='storefront_publication'")).rows[0].value;assert.equal(record.pending,false);assert.equal(record.revision,record.publishedRevision);
});
test('successful legacy and native saves publish current prices, unlisting and restoration before replying',async()=>{
 watch.variants[0].price='13.000';const saved=await owner('post','/products',watch);assert.equal(saved.status,200);assert.equal(saved.headers['x-storefront-publication'],'published');assert.equal((await current()).products.find(p=>p.id===watch.id).variants[0].price,'13.000');
 const native=action=>request(app).post('/api/admin/products/'+watch.nativeId+'/'+action).set('Authorization','Bearer '+token);
 assert.equal((await native('unlist')).status,200);assert.ok(!(await current()).products.some(p=>p.id===watch.id));assert.equal((await native('live')).status,200);assert.ok((await current()).products.some(p=>p.id===watch.id));
});
test('publication failures keep the saved operation, persist pending state, and retry without repeating a mutation',async()=>{
 const previous=(await(await bucket.get(snapshotKey)).json()).revision;
 assert.equal((await request(app).post('/api/storefront/admin/control/publication').set('Origin','http://localhost:5173').send({})).status,401);assert.equal((await(await bucket.get(snapshotKey)).json()).revision,previous);
 unavailable=true;watch.variants[0].price='11.000';const saved=await owner('post','/products',watch);assert.equal(saved.status,200);assert.equal(saved.headers['x-storefront-publication'],'pending');assert.equal((await db.query("SELECT value FROM store_settings WHERE key='storefront_publication'")).rows[0].value.pending,true);
 unavailable=false;assert.equal((await owner('post','/control/publication',{})).status,200);assert.equal((await current()).products.find(p=>p.id===watch.id).variants[0].price,'11.000');assert.equal((await db.query("SELECT value FROM store_settings WHERE key='storefront_publication'")).rows[0].value.pending,false);
});
test('order requests stay live and delivery publishes a one-time stock deduction',async()=>{
 const revision=(await(await bucket.get(snapshotKey)).json()).revision;
 const details={fullName:'Synthetic publication test',phone:'+96599999999',country:'Kuwait',city:'Test city',area:'Test area',block:'1',street:'Test street',building:'1',consent:true};
 const order=await request(app).post('/api/storefront/orders').set('Origin','http://localhost:5173').send({details,requestKey:crypto.randomUUID(),items:[{productId:watch.id,variant:0,quantity:1}]});assert.equal(order.status,201);assert.equal(order.body.total,'11.000');assert.equal((await(await bucket.get(snapshotKey)).json()).revision,revision);
 assert.equal((await owner('post','/orders/'+order.body.id,{status:'paid',collectionVerified:true})).status,200);
 const delivered=()=>owner('post','/orders/'+order.body.id,{status:'fulfilled',deliveryConfirmed:true});assert.equal((await delivered()).status,200);assert.equal((await current()).products.find(p=>p.id===watch.id).variants[0].stock,99);assert.equal((await delivered()).status,200);assert.equal((await current()).products.find(p=>p.id===watch.id).variants[0].stock,99);
});
