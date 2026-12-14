process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');let cookie,csrf,products;
const headers=r=>r.set('Origin','http://localhost:5173').set('Host','localhost:5173');
const owner=(method,url,body,token=csrf)=>headers(request(app)[method]('/api/storefront/admin'+url)).set('Cookie',cookie).set('X-CSRF-Token',token).send(body);
before(async()=>{await setup();await require('../scripts/import-diamond.cjs').importCatalogue();const login=await headers(request(app).post('/api/storefront/admin/login')).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});assert.equal(login.status,200,JSON.stringify(login.body));cookie=login.headers['set-cookie'][0].split(';')[0];csrf=login.body.csrf;products=(await owner('get','/products')).body.products});
after(()=>db.pool.end());
test('storefront keeps native model identities and reviewed colour SKUs',async()=>{const response=await request(app).get('/api/storefront/catalogue');assert.equal(response.status,200);assert.equal(response.body.products.length,28);assert.equal(response.body.products.reduce((n,p)=>n+p.variants.length,0),require('../../web/src/data/products.json').products.flatMap(p=>p.variants).length);const expected=require('../../tests/fixtures/approved-sku-roster.json').filter(row=>row.active);for(const row of expected){const variant=response.body.products.flatMap(p=>p.variants).find(v=>v.sku===row.sku);assert.equal(variant.gender,row.gender,row.sku);assert.equal(variant.brand,row.brand,row.sku);assert.equal(variant.alsoUnisex===true,row.alsoUnisex===true,row.sku)}assert.equal(expected.filter(row=>row.gender==='men').length,82);assert.equal(expected.filter(row=>row.gender==='women').length,90);assert.equal((await db.query('SELECT COUNT(*)::int n FROM products')).rows[0].n,28)});
test('cookie owner writes require CSRF; prices and unlisting update the native API',async()=>{const product=structuredClone(products.find(p=>p.id==='fleur'));product.variants[0].price='19.750';product.variants[1].price=null;assert.equal((await owner('post','/products',product,'wrong')).status,403);const saved=await owner('post','/products',product);assert.equal(saved.status,200,JSON.stringify(saved.body));const native=await request(app).get('/api/products/sweet-alhambra');assert.equal(native.body.product.variants[0].selling_price,'19.750');const quote=await request(app).post('/api/cart/quote').send({items:[{productId:saved.body.nativeId,variantId:saved.body.variants[0].nativeId,qty:2}]});assert.equal(quote.status,200,JSON.stringify(quote.body));assert.equal(quote.body.subtotal,'39.500');assert.equal((await request(app).post('/api/cart/quote').send({items:[{productId:saved.body.nativeId,variantId:saved.body.variants[1].nativeId,qty:1}]})).status,409);product.published=false;assert.equal((await owner('post','/products',product)).status,200);assert.equal((await request(app).get('/api/products/sweet-alhambra')).status,404);product.published=true;assert.equal((await owner('post','/products',product)).status,200)});
test('WhatsApp requests are canonical, idempotent and remain unpaid',async()=>{const details={fullName:'Storefront Test',phone:'+965 99999999',country:'Kuwait',city:'City',area:'Area',block:'1',street:'Street',building:'10',consent:true};const body={details,requestKey:crypto.randomUUID(),items:[{productId:'fleur',variant:0,quantity:2,price:'0.001'}]};const send=()=>headers(request(app).post('/api/storefront/orders')).send(body);const result=await send();assert.equal(result.status,201,JSON.stringify(result.body));assert.equal(result.body.items[0].name,'Sweet Alhambra');assert.equal(result.body.total,'39.500');assert.equal((await send()).body.id,result.body.id);assert.equal((await db.query("SELECT COUNT(*)::int n FROM orders WHERE payment_method='WHATSAPP'")).rows[0].n,1);assert.equal((await db.query('SELECT COUNT(*)::int n FROM payments')).rows[0].n,0);body.details.street='Updated Street';const edited=await send();assert.equal(edited.status,201,JSON.stringify(edited.body));assert.equal(edited.body.id,result.body.id);assert.equal((await owner('post','/orders/'+result.body.id,{status:'confirmed',note:'Owner review'})).status,200);assert.equal((await db.query('SELECT status FROM orders WHERE order_number=$1',[result.body.id])).rows[0].status,'PENDING_PAYMENT');assert.equal((await owner('delete','/orders/'+result.body.id)).status,200);assert.equal((await owner('get','/orders')).body.orders.length,0)});
test('newsletter requires explicit consent and has no duplicate subscriptions',async()=>{const subscribe=body=>headers(request(app).post('/api/storefront/newsletter')).send(body);assert.equal((await subscribe({email:'test@example.invalid',consent:false})).status,400);assert.equal((await subscribe({email:'test@example.invalid',consent:true})).status,200);assert.equal((await subscribe({email:'test@example.invalid',consent:true})).status,200);assert.equal((await db.query('SELECT COUNT(*)::int n FROM storefront_subscribers')).rows[0].n,1)});

test('manual payment requires a quote and delivery deducts stock exactly once',async()=>{
 const p=structuredClone(products.find(p=>p.id==='integrated-round'));p.variants[0].stock=3;p.variants[0].price=null;
 assert.equal((await owner('post','/products',p)).status,200);
 const saved=await headers(request(app).post('/api/storefront/orders')).send({details:{fullName:'Payment Test',phone:'+965 99999999',country:'Kuwait',city:'City',area:'Area',block:'1',street:'Street',building:'1',consent:true},requestKey:crypto.randomUUID(),items:[{productId:p.id,variant:0,quantity:2}]});
 assert.equal(saved.status,201,JSON.stringify(saved.body));assert.equal(saved.body.total,null);
 const url='/orders/'+saved.body.id;
 assert.equal((await owner('post',url,{status:'fulfilled'})).status,409);
 assert.equal((await owner('post',url,{status:'paid'})).status,400);
 assert.equal((await owner('post',url,{status:'paid',quotedTotal:'27.250'})).status,200);
 assert.equal((await owner('post',url,{status:'paid',quotedTotal:'27.250'})).status,200);
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[p.variants[0].nativeId])).rows[0].inventory_quantity,3);
 assert.equal((await db.query("SELECT COUNT(*)::int n FROM payments WHERE provider='whatsapp'")).rows[0].n,1);
 assert.equal((await owner('post',url,{status:'paid',quotedTotal:'0.001'})).status,409);
 assert.equal((await owner('post',url,{status:'fulfilled',quotedTotal:'27.250'})).status,200);
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[p.variants[0].nativeId])).rows[0].inventory_quantity,1);
 assert.equal((await owner('post',url,{status:'fulfilled',quotedTotal:'27.250'})).status,200);
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[p.variants[0].nativeId])).rows[0].inventory_quantity,1);
});

test('image uploads are decoded, deduplicated, served and assignable to A+ galleries',async()=>{
 const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'diamond-media-test-')),previous=process.env.MEDIA_PROVIDER;
 process.env.MEDIA_PROVIDER='local';process.env.STOREFRONT_DATA_DIR=directory;
 try{
  const png=await require('sharp')({create:{width:32,height:48,channels:3,background:'#203c2c'}}).png().toBuffer();
  const upload=()=>headers(request(app).post('/api/storefront/admin/media?filename=test.png')).set('Cookie',cookie).set('X-CSRF-Token',csrf).set('Content-Type','image/png').send(png);
  const first=await upload();assert.equal(first.status,201,JSON.stringify(first.body));
  assert.equal((await upload()).body.key,first.body.key);assert.equal((await fs.readdir(directory)).filter(name=>name.endsWith('.webp')).length,1);assert.equal((await fs.readdir(path.join(directory,'originals'))).length,1);assert.equal(first.body.originalAvailable,true);
  assert.equal((await request(app).get(first.body.url)).status,200);
  const p=structuredClone(products.find(p=>p.id==='forma'));p.variants[0].images=[first.body.key];p.variants[0].aplus={backImage:first.body.key};
  const saved=await owner('post','/products',p);assert.equal(saved.status,200,JSON.stringify(saved.body));assert.equal(saved.body.variants[0].aplus.backImage,first.body.key);
  const bad=await headers(request(app).post('/api/storefront/admin/media')).set('Cookie',cookie).set('X-CSRF-Token',csrf).set('Content-Type','image/png').send(Buffer.from('<svg>not a photo</svg>'));
  assert.equal(bad.status,400);
 }finally{
  process.env.MEDIA_PROVIDER=previous;delete process.env.STOREFRONT_DATA_DIR;
  assert.ok(path.resolve(directory).startsWith(path.resolve(os.tmpdir())+path.sep+'diamond-media-test-'));
  await fs.rm(directory,{recursive:true,force:true});
 }
});
test('owners can change additional Unisex placement without changing the primary audience or finish identity',async()=>{
 const product=structuredClone(products.find(p=>p.id==='tonneau-sport')),index=product.variants.findIndex(v=>v.sku==='DM-009-07'),finish=product.variants[index];
 assert.equal(finish.gender,'men');assert.equal(finish.alsoUnisex,true);
 finish.alsoUnisex=false;
 const saved=await owner('post','/products',product);assert.equal(saved.status,200,JSON.stringify(saved.body));
 let current=(await request(app).get('/api/storefront/catalogue')).body.products.find(p=>p.id===product.id).variants[index];
 assert.equal(current.gender,'men');assert.equal(current.alsoUnisex,false);assert.equal(current.sku,finish.sku);assert.deepEqual(current.images,finish.images);
 finish.alsoUnisex='true';assert.equal((await owner('post','/products',product)).status,400);
 finish.alsoUnisex=true;assert.equal((await owner('post','/products',product)).status,200);
 current=(await request(app).get('/api/storefront/catalogue')).body.products.find(p=>p.id===product.id).variants[index];assert.equal(current.alsoUnisex,true);
});
