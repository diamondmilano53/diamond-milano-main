process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');
const cache=require('../src/services/public-catalogue-cache'),catalog=require('../src/services/storefront-catalogue');
const auth=require('../src/middleware/auth');
let token,watch,cookie,csrf,requests=[];
const owner=(method,url,body)=>request(app)[method]('/api/storefront/admin'+url).set('Origin','http://localhost:5173').set('Cookie',cookie).set('X-CSRF-Token',csrf).send(body);
const publicGet=()=>request(app).get('/api/storefront/catalogue');
const details={fullName:'Synthetic traffic buyer',phone:'+96599999999',country:'Kuwait',city:'Test city',area:'Test area',block:'1',street:'Test street',building:'1',consent:true};
let reads=0,rowBytes=0;const query=db.query;
before(async()=>{
 token=await setup();await require('../scripts/import-diamond.cjs').importCatalogue();
 const login=await request(app).post('/api/storefront/admin/login').set('Origin','http://localhost:5173').send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});
 cookie=login.headers['set-cookie'][0].split(';')[0];csrf=login.body.csrf;
 watch=structuredClone((await owner('get','/products')).body.products.find(p=>p.id==='fleur'));
 watch.variants[0].price='12.000';watch.variants[0].stock=100;assert.equal((await owner('post','/products',watch)).status,200);
 db.query=async(...args)=>{const result=await query(...args);if(/^SELECT/i.test(args[0])){reads++;rowBytes+=Buffer.byteLength(JSON.stringify(result.rows));}return result;};
});
after(async()=>{db.query=query;cache.invalidate();await db.pool.end()});

test('public bursts and the legacy endpoint share one database snapshot',async()=>{
 cache.invalidate();reads=0;rowBytes=0;
 const cold=await publicGet();assert.equal(cold.status,200);const coldReads=reads,coldBytes=rowBytes;
 const results=await Promise.all(Array.from({length:50},(_,i)=>request(app).get(i%2?'/api/storefront/catalogue':'/api/storefront/catalogue.js')));
 assert.ok(results.every(result=>result.status===200));assert.equal(reads,coldReads);
 const fresh=await catalog.load();assert.deepEqual(cold.body.products,JSON.parse(JSON.stringify(fresh.products)));assert.deepEqual(cold.body.images,fresh.images);
 console.log(JSON.stringify({syntheticCatalogue:{coldSqlReads:coldReads,approximateJsonRowBytes:coldBytes,additionalSqlReadsFor50Requests:0,byteMetric:'Serialized synthetic result rows, not measured Neon wire traffic'}}));
});
test('failed writes and quote requests do not flush the public snapshot',async()=>{
 await publicGet();reads=0;
 assert.equal((await request(app).post('/api/storefront/admin/products').set('Origin','http://localhost:5173').send(watch)).status,401);
 assert.equal((await publicGet()).status,200);assert.equal(reads,0);
 const quote=await request(app).post('/api/cart/quote').send({items:[{productId:watch.nativeId,variantId:watch.variants[0].nativeId,qty:1}]});assert.equal(quote.status,200);
 reads=0;await publicGet();assert.equal(reads,0);
});
test('successful price edits, unlisting and restoration invalidate immediately',async()=>{
 watch.variants[0].price='13.000';assert.equal((await owner('post','/products',watch)).status,200);
 let current=(await publicGet()).body.products.find(p=>p.id===watch.id);assert.equal(current.variants[0].price,'13.000');
 const native=action=>request(app).post('/api/admin/products/'+watch.nativeId+'/'+action).set('Authorization','Bearer '+token);
 assert.equal((await native('unlist')).status,200);assert.ok(!(await publicGet()).body.products.some(p=>p.id===watch.id));
 assert.equal((await native('live')).status,200);assert.ok((await publicGet()).body.products.some(p=>p.id===watch.id));
});
test('checkout bypasses cached prices and stock, including direct inventory corrections',async()=>{
 await publicGet();await db.query('UPDATE product_variants SET selling_price=11.000,inventory_quantity=2 WHERE id=$1',[watch.variants[0].nativeId]);
 const send=quantity=>request(app).post('/api/storefront/orders').set('Origin','http://localhost:5173').send({details,requestKey:crypto.randomUUID(),items:[{productId:watch.id,variant:0,quantity}]});
 const order=await send(1);assert.equal(order.status,201,JSON.stringify(order.body));assert.equal(order.body.total,'11.000');requests.push(order.body);
 assert.equal((await send(3)).status,409);
});
test('alert deltas contain only IDs/timestamps and pending count; full order details remain on demand',async()=>{
 const first=await owner('get','/orders/notifications');assert.equal(first.status,200);assert.equal(first.body.pending,1);
 assert.deepEqual(Object.keys(first.body).sort(),['orders','pending']);assert.deepEqual(Object.keys(first.body.orders[0]).sort(),['created','id']);
 const cursor=Math.max(...first.body.orders.map(o=>o.created));
 assert.equal((await owner('get','/orders/notifications?since='+cursor)).body.orders.length,1);
 assert.equal((await owner('get','/orders/notifications?since=bad')).status,400);
 const all=await owner('get','/orders');assert.equal(all.status,200);assert.equal(all.body.orders[0].details.fullName,details.fullName);assert.equal(all.body.orders[0].items[0].sku,watch.variants[0].sku);assert.ok(all.body.orders[0].items[0].image);
 const bytes=Buffer.byteLength(JSON.stringify(first.body)),fullBytes=Buffer.byteLength(JSON.stringify(all.body));assert.ok(bytes<fullBytes/3);
 for(const role of ['CATALOG_MANAGER','CONTENT_MANAGER','ORDER_MANAGER']){
  const user=(await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,'unusable',$3) RETURNING *",[role,role.toLowerCase()+'@example.invalid',role])).rows[0];
  assert.equal((await request(app).get('/api/storefront/admin/orders/notifications').set('Authorization','Bearer '+auth.issue(user,'admin'))).status,role==='ORDER_MANAGER'?200:403);
 }
 assert.equal((await request(app).get('/api/storefront/admin/orders/notifications')).status,401);
 console.log(JSON.stringify({syntheticAlert:{deltaResponseBytes:bytes,fullOrderResponseBytes:fullBytes,noCustomerDataInDelta:true}}));
});
test('delivery invalidates displayed stock and repeated delivery still deducts only once',async()=>{
 const id=requests[0].id;
 assert.equal((await owner('post','/orders/'+id,{status:'paid',collectionVerified:true})).status,200);
 const stock=async()=>(await publicGet()).body.products.find(p=>p.id===watch.id).variants[0].stock;
 assert.equal(await stock(),2);
 assert.equal((await owner('post','/orders/'+id,{status:'fulfilled',deliveryConfirmed:true})).status,200);
 assert.equal(await stock(),1);
 assert.equal((await owner('post','/orders/'+id,{status:'fulfilled',deliveryConfirmed:true})).status,200);
 assert.equal(await stock(),1);
});
