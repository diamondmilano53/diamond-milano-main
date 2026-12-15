process.env.STOREFRONT_ENABLED='true';
const {test,before,after,mock}=require('node:test'),assert=require('node:assert/strict');
const {db,app,request,setup}=require('./fixture.cjs');
const origin='http://localhost:5173';let cookie,csrf;
before(async()=>{await setup();await require('../scripts/import-diamond.cjs').importCatalogue();const login=await request(app).post('/api/storefront/admin/login').set('Origin',origin).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});cookie=login.headers['set-cookie'].find(v=>v.startsWith('dm_retail_owner=')).split(';')[0];csrf=login.body.csrf;process.env.FRONTEND_URL='https://translation.example.invalid';process.env.R2_GATEWAY_SECRET='isolated-translation-secret-not-production';});
after(()=>db.pool.end());
const send=(body,token=csrf)=>request(app).post('/api/storefront/admin/control/translate-arabic').set('Origin',origin).set('Cookie',cookie).set('X-CSRF-Token',token).send(body);
test('Arabic product translation is authenticated, CSRF protected and role scoped',async()=>{
 assert.equal((await request(app).post('/api/storefront/admin/control/translate-arabic').set('Origin',origin).send({fields:[]})).status,401);
 assert.equal((await send({fields:[{key:'colour',text:'Blue'}]},'')).status,403);
 const user=(await db.query("INSERT INTO admin_users(name,email,password_hash,role) SELECT 'Order only','order-only@example.invalid',password_hash,'ORDER_MANAGER' FROM admin_users LIMIT 1 RETURNING id")).rows[0];
 const login=await request(app).post('/api/storefront/admin/login').set('Origin',origin).send({username:'order-only@example.invalid',password:'Isolated-test-password!'});const staffCookie=login.headers['set-cookie'].find(v=>v.startsWith('dm_retail_owner=')).split(';')[0];
 assert.equal((await request(app).post('/api/storefront/admin/control/translate-arabic').set('Origin',origin).set('Cookie',staffCookie).set('X-CSRF-Token',login.body.csrf).send({fields:[{key:'finish',text:'Blue'}]})).status,403);assert.ok(user.id);
});
test('known colour phrases and approved names translate without sending data to a provider',async()=>{
 const stub=mock.method(globalThis,'fetch',()=>{throw Error('No external request expected');});try{const r=await send({fields:[{key:'finish',text:'Silver'},{key:'brand',text:'Diamond Milano'}]});assert.equal(r.status,200);assert.deepEqual(r.body.fields,[{key:'finish',text:'فضي'},{key:'brand',text:'دايموند ميلانو'}]);assert.equal(r.body.reviewRequired,true);assert.equal(stub.mock.calls.length,0);}finally{stub.mock.restore();}
});
test('free product copy uses a fixed private translation gateway and never saves catalogue copy automatically',async()=>{
 const count=(await db.query('SELECT COUNT(*)::int n FROM products')).rows[0].n;
 const stub=mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(url,'https://translation.example.invalid/__translate');assert.equal(options.redirect,'error');assert.match(options.headers.Authorization,/^Bearer /);assert.deepEqual(JSON.parse(options.body),{texts:['A watch with a blue dial']});return Response.json({translations:['ساعة بمينا أزرق']});});
 try{const r=await send({fields:[{key:'description',text:'A watch with a blue dial'}]});assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.fields[0].text,'ساعة بمينا أزرق');assert.match(r.headers['cache-control'],/no-store/);assert.equal((await db.query('SELECT COUNT(*)::int n FROM products')).rows[0].n,count);}finally{stub.mock.restore();}
});
test('invalid batches, changed numbers/references, outages and budget exhaustion never produce fake Arabic',async()=>{
 for(const fields of [[],[{key:'x',text:'x'.repeat(1201)}],[{key:'a',text:'Blue'},{key:'a',text:'Gold'}]])assert.equal((await send({fields})).status,400);
 const service=require('../src/services/admin-translation');assert.throws(()=>service.verify('40 mm case','علبة ٤١ مم'),/number/);assert.equal(service.verify('40 mm case','علبة ٤٠ مم'),'علبة ٤٠ مم');assert.throws(()=>service.verify('Watch DM-999-01','ساعة DM-999-02'),/reference/);assert.throws(()=>service.verify('Blue watch','Blue watch'),/incomplete/);
 let stub=mock.method(globalThis,'fetch',async()=>Response.json({translations:['ساعة 99 مم']}));try{assert.equal((await send({fields:[{key:'desc',text:'Watch 40 mm'}]})).status,502);}finally{stub.mock.restore();}
 stub=mock.method(globalThis,'fetch',async()=>{throw Error('Private upstream failure');});try{const r=await send({fields:[{key:'desc',text:'A watch with a white dial'}]});assert.equal(r.status,503);assert.ok(!JSON.stringify(r.body).includes('Private upstream'));}finally{stub.mock.restore();}
 await db.query("INSERT INTO store_settings(key,value) VALUES('admin_translation_daily_usage',$1) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",[JSON.stringify({date:new Date().toISOString().slice(0,10),characters:20000})]);assert.equal((await send({fields:[{key:'desc',text:'Another watch description'}]})).status,429);
});
test('guided full-editor revisions prevent a stock deduction being overwritten by a stale product form',async()=>{
 const workspace=require('../src/services/catalogue-workspace'),catalogue=require('../src/services/storefront-catalogue');let data=await workspace.snapshot(),p=data.products[0],r=data.revisions[p.nativeId];
 const expectedState={updatedAt:r.updatedAt,variants:Object.fromEntries(Object.values(r.variants).map(v=>[v.id,{updatedAt:v.updatedAt,quantity:v.quantity}]))};
 const body={...p,expectedState,variants:p.variants.map(v=>({...v,stock:v.inventoryQuantity}))};const target=p.variants[0];await db.query('UPDATE product_variants SET inventory_quantity=99 WHERE id=$1',[target.nativeId]);
 await assert.rejects(catalogue.save(body),e=>e.status===409);assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[target.nativeId])).rows[0].inventory_quantity,99);
 data=await workspace.snapshot();p=data.products[0];r=data.revisions[p.nativeId];body.expectedState={updatedAt:r.updatedAt,variants:Object.fromEntries(Object.values(r.variants).map(v=>[v.id,{updatedAt:v.updatedAt,quantity:v.quantity}]))};body.variants=p.variants.map(v=>({...v,stock:v.inventoryQuantity}));body.description=['Edited English','عربية معدلة'];const saved=await catalogue.save(body);assert.equal(saved.variants[0].inventoryQuantity,99);assert.deepEqual(saved.description,body.description);
});
test('new custom watch titles keep their Arabic title through save and catalogue reads',async()=>{
 const catalogue=require('../src/services/storefront-catalogue'),data=await catalogue.load(true),base=data.products[0];
 const saved=await catalogue.save({...base,id:'simple-translation-test',slug:'simple-translation-test',sku:'DM-999',name:'Ocean Watch',nameAr:'ساعة المحيط',published:false,variants:[{...base.variants[0],sku:'DM-999-01',stock:100,dial:['Blue','أزرق']}]});assert.equal(saved.nameAr,'ساعة المحيط');assert.equal(saved.variants[0].modelName[1],'ساعة المحيط');assert.equal(saved.variants[0].inventoryQuantity,100);
});
