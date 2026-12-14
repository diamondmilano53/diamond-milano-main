process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');const origin='http://localhost:5173';let cookie,csrf,order,product;
const call=(method,path,body,token=csrf)=>request(app)[method]('/api/storefront/admin'+path).set('Origin',origin).set('Cookie',cookie).set('X-CSRF-Token',token).send(body);
before(async()=>{await setup();await require('../scripts/import-diamond.cjs').importCatalogue();const login=await request(app).post('/api/storefront/auth/login').set('Origin',origin).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});cookie=login.headers['set-cookie'].find(s=>s.startsWith('dm_retail_owner=')).split(';')[0];csrf=login.body.csrf;product=(await call('get','/products')).body.products[0];});after(()=>db.pool.end());
test('the dashboard and protected native controls use the same real catalogue',async()=>{
 const overview=await call('get','/control/overview');assert.equal(overview.status,200,JSON.stringify(overview.body));const skus=require('../../web/src/data/products.json').products.flatMap(p=>p.variants);
 assert.equal(overview.body.products.models,28);assert.equal(overview.body.products.total,skus.length);
 assert.equal(overview.body.products.listed,skus.filter(v=>v.active!==false).length);
 assert.equal(overview.body.products.recorded_units,null);assert.equal(overview.body.products.untracked,skus.length);assert.equal(overview.body.payment,'WHATSAPP');
 const categories=await call('get','/native/categories');assert.equal(categories.status,200);assert.ok(categories.body.some(c=>c.slug==='women'));
 assert.equal((await call('patch','/native/settings',{general:{name:'Do not apply'}},'incorrect')).status,403);
 assert.equal((await request(app).get('/api/storefront/admin/control/buyers')).status,401);
});

test('public media follows published finishes and homepage selections',async()=>{
 const key='unused-library-image';
 await db.query('INSERT INTO storefront_media(key,url,metadata) VALUES($1,$2,$3)',[key,'/media/test-unassigned.webp','{}']);
 const catalog=await request(app).get('/api/storefront/catalogue');
 assert.equal(catalog.status,200);
 assert.ok(!(key in catalog.body.images));
 assert.ok(!(key in catalog.body.details));
 const {products,images}=catalog.body;
 for(const watch of products){
  for(const finish of watch.variants){
   if(finish.active)assert.ok(finish.images.length && finish.images.every(key=>images[key]),finish.sku);
   else {assert.equal(finish.sku,'');assert.deepEqual(finish.images,[]);}
  }
 }
 assert.ok((await call('get','/products')).body.images[key]);
});
test('counts physical stock once, including unlisted stock and a tracked zero',async()=>{
 const ids=product.variants.slice(0,3).map(v=>v.nativeId);
 try {
  await db.query('UPDATE products SET inventory_quantity=99 WHERE id=$1',[product.nativeId]);
  await db.query('UPDATE product_variants SET inventory_quantity=CASE WHEN id=$1 THEN 7 WHEN id=$2 THEN 0 ELSE 3 END WHERE id=ANY($3::int[])',[ids[0],ids[1],ids]);
  await db.query("UPDATE product_variants SET status='DRAFT' WHERE id=$1",[ids[2]]);
  const {products}= (await call('get','/control/overview')).body;
  assert.equal(products.recorded_units,10);assert.equal(products.untracked,products.total-3);
  const row=(await call('get','/control/listings')).body.find(p=>p.id===product.nativeId);
  assert.equal(row.recorded_units,10);assert.equal(row.active_variants,product.variants.length-1);
  assert.equal(row.finishes.find(v=>v.sku===product.variants[1].sku).quantity,0);
  assert.equal(row.finishes.find(v=>v.sku===product.variants[2].sku).listed,false);
 } finally {
  await db.query('UPDATE products SET inventory_quantity=NULL WHERE id=$1',[product.nativeId]);
  await db.query("UPDATE product_variants SET inventory_quantity=NULL,status='ACTIVE' WHERE id=ANY($1::int[])",[ids]);
 }
});
test('guest details are visible in Customers before any WhatsApp message or payment is sent',async()=>{
 const details={fullName:'Guest Buyer',phone:'+96599999999',email:'guest@example.invalid',country:'Kuwait',city:'Kuwait City',area:'Salmiya',block:'1',street:'Street 5',building:'20',consent:true};
 const r=await request(app).post('/api/storefront/orders').set('Origin',origin).send({details,requestKey:crypto.randomUUID(),items:[{productId:product.id,variant:0,quantity:1}]});assert.equal(r.status,201,JSON.stringify(r.body));order=r.body;
 const buyers=await call('get','/control/buyers?search=Guest');assert.equal(buyers.status,200,JSON.stringify(buyers.body));assert.equal(buyers.body.total,1);const buyer=buyers.body.buyers[0];assert.equal(buyer.phone,'+96599999999');assert.equal(buyer.email,'guest@example.invalid');assert.equal(buyer.address.street,'Street 5');assert.equal(buyer.order_count,1);
 assert.equal((await db.query('SELECT COUNT(*)::int n FROM customers')).rows[0].n,0);assert.equal((await db.query('SELECT COUNT(*)::int n FROM payments')).rows[0].n,0);
 assert.equal((await call('get','/orders')).body.orders[0].status,'awaiting-whatsapp');
});
test('a global out-of-stock control blocks checkout and manual payment without erasing an order',async()=>{
 assert.equal((await call('post','/native/products/'+product.nativeId+'/out-of-stock',{})).status,200);
 const catalog=await request(app).get('/api/storefront/catalogue');assert.ok(catalog.body.products.find(p=>p.id===product.id).variants.every(v=>v.stock===0));
 assert.equal((await call('post','/orders/'+order.id,{status:'paid',quotedTotal:'20.000'})).status,409);
 assert.equal((await call('post','/native/products/'+product.nativeId+'/in-stock',{})).status,200);
});
test('storefront content accepts existing images and rejects arbitrary references',async()=>{
 assert.equal((await call('put','/control/content',{heroImage:'javascript:alert(1)'})).status,400);
 const content={heroImage:product.variants[0].images[0],heroTitle:['A new heading','عنوان جديد']};const r=await call('put','/control/content',content);assert.equal(r.status,200,JSON.stringify(r.body));
 const catalog=await request(app).get('/api/storefront/catalogue');assert.equal(catalog.body.settings.content.heroTitle[0],'A new heading');
});
test('page counts are off by default and never accept query strings or personal details',async()=>{
 const visit=(body,headers={})=>{let r=request(app).post('/api/storefront/visits').set('Origin',origin);for(const [key,value] of Object.entries(headers))r=r.set(key,value);return r.send(body)};
 const body={sessionId:crypto.randomUUID(),path:'/collection'};assert.equal((await visit(body)).status,204);assert.equal((await db.query('SELECT COUNT(*)::int n FROM storefront_visits')).rows[0].n,0);
 assert.equal((await call('put','/control/traffic',{enabled:true})).status,200);
 assert.equal((await visit({...body,path:'/account?email=private@example.invalid'})).status,400);assert.equal((await visit(body,{DNT:'1'})).status,204);assert.equal((await visit(body,{'Sec-GPC':'1'})).status,204);
 assert.equal((await visit(body)).status,204);const report=await call('get','/control/traffic');assert.equal(report.body.summary.views,1);assert.equal(report.body.summary.visitors,1);assert.equal(report.body.pages[0].path,'/collection');
 for(const path of ['/gallery','/shopping-in-kuwait','/ar/watches/justdate'])assert.equal((await visit({...body,path})).status,204);
 for(const path of ['/ar/watches/justdate?email=private@example.invalid','/admin/evolix','/ar/watches/../../account'])assert.equal((await visit({...body,path})).status,400);
});
test('catalogue staff cannot view customer data or change settings through either API',async()=>{
 const user=(await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Catalogue staff','control-staff@example.invalid',$1,'CATALOG_MANAGER') RETURNING *",[await require('../src/services/passwords').hash('s')])).rows[0];
 const bearer=require('../src/middleware/auth').issue(user,'admin');const access=path=>request(app).get('/api/storefront/admin'+path).set('Authorization','Bearer '+bearer);
 assert.equal((await access('/control/buyers')).status,403);assert.equal((await access('/native/customers')).status,403);assert.equal((await access('/native/settings')).status,403);assert.equal((await access('/native/categories')).status,200);
 assert.equal((await call('delete','/orders/'+order.id)).status,200);assert.equal((await call('get','/control/buyers')).body.total,0);
});
