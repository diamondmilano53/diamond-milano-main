process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup,checkout}=require('./fixture.cjs');
const gateway=require('../src/services/gateway');let gatewayCalls=0;
const originalGateway=gateway.initiatePayment;gateway.initiatePayment=async()=>{gatewayCalls++;throw Error('No payment gateway is allowed in these tests')};
const methods=require('../../web/src/data/checkout-payments.json');
const customer={fullName:'Synthetic payment choice buyer',phone:'+96599999999',country:'Kuwait',city:'Test city',area:'Test area',block:'1',street:'Test street',building:'1',consent:true};
let watch,index,variantId,cookie,csrf;
const save=(paymentPreference,key=crypto.randomUUID(),extra={})=>request(app).post('/api/storefront/orders').set('Origin','http://localhost:5173').send({details:customer,requestKey:key,saveDetails:false,items:[{productId:watch.id,variant:index,quantity:1}],...(paymentPreference===undefined?{}:{paymentPreference}),...extra});
const owner=(number,body)=>request(app).post('/api/storefront/admin/orders/'+number).set('Origin','http://localhost:5173').set('Cookie',cookie).set('X-CSRF-Token',csrf).send(body);
const state=async number=>({order:(await db.query('SELECT * FROM orders WHERE order_number=$1',[number])).rows[0],payments:(await db.query('SELECT * FROM payments WHERE order_id=(SELECT id FROM orders WHERE order_number=$1) ORDER BY id',[number])).rows,history:(await db.query('SELECT * FROM order_status_history WHERE order_id=(SELECT id FROM orders WHERE order_number=$1) ORDER BY id',[number])).rows});
before(async()=>{
 await setup();await require('../scripts/import-diamond.cjs').importCatalogue();
 watch=(await require('../src/services/storefront-catalogue').load(true)).products.find(p=>p.id==='juste');index=watch.variants.findIndex(v=>v.active);variantId=watch.variants[index].nativeId;
 await db.query("UPDATE product_variants SET inventory_quantity=100,stock_status='IN_STOCK' WHERE id=$1",[variantId]);
 const login=await request(app).post('/api/storefront/admin/login').set('Origin','http://localhost:5173').send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});cookie=login.headers['set-cookie'][0].split(';')[0];csrf=login.body.csrf;
});
after(async()=>{gateway.initiatePayment=originalGateway;await db.pool.end()});
for(const method of methods.options)test(method.code+' saves an unpaid preference with the exact watch, without generating or processing payment',async()=>{
 const result=await save(method.code,crypto.randomUUID(),{paymentStatus:'SUCCESS',paid:true});assert.equal(result.status,201,JSON.stringify(result.body));assert.equal(result.body.paymentPreference,method.code);assert.deepEqual(result.body.paymentPreferenceLabel,method.label);
 const saved=await state(result.body.id);assert.equal(saved.order.payment_method,'WHATSAPP');assert.equal(saved.order.whatsapp_details.paymentPreference,method.code);assert.equal(saved.order.status,'PENDING_PAYMENT');assert.equal(saved.order.whatsapp_status,'awaiting-whatsapp');assert.equal(saved.payments.length,0);assert.equal(saved.history.length,1);
 assert.equal(result.body.items[0].sku,watch.variants[index].sku);assert.equal(result.body.items[0].price,watch.variants[index].price);assert.match(result.body.items[0].productPath,/sku=/);assert.ok(result.body.items[0].image);
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[variantId])).rows[0].inventory_quantity,100);assert.equal(gatewayCalls,0);assert.equal(result.body.paymentUrl,undefined);assert.equal(result.body.redirect_url,undefined);
 const invoice=await request(app).get('/api/storefront/admin/orders/'+result.body.id+'/invoice').set('Cookie',cookie);assert.equal(invoice.status,409);
 if(method.code==='STAFF_KNET_LINK'){assert.equal((await owner(result.body.id,{status:'awaiting-payment'})).status,200);assert.equal((await state(result.body.id)).payments.length,0);assert.equal((await state(result.body.id)).order.status,'PENDING_PAYMENT');}
});
test('cash, automatic online methods, URLs and malformed preferences are rejected without saving an order',async()=>{
 const before=(await db.query('SELECT COUNT(*)::int n FROM orders')).rows[0].n;
 for(const method of ['CARD_ON_DELIVERY','COD','CASH','CASH_ON_DELIVERY','ONLINE','KNET','https://example.invalid/pay',null,{},[]])assert.equal((await save(method)).status,400);
 assert.equal((await db.query('SELECT COUNT(*)::int n FROM orders')).rows[0].n,before);assert.equal(gatewayCalls,0);
});
test('same-key retries do not duplicate orders or replace the saved preference',async()=>{
 const key=crypto.randomUUID(),first=await save('STAFF_KNET_LINK',key),before=await state(first.body.id),again=await save('STAFF_KNET_LINK',key);assert.equal(again.status,201);assert.equal(again.body.id,first.body.id);assert.deepEqual(await state(first.body.id),before);
 assert.equal((await save('CARD_ON_DELIVERY',key)).status,400);assert.deepEqual(await state(first.body.id),before);
});
test('existing requests without a preference are replayed without backfilling or rewriting their payment history',async()=>{
 const key=crypto.randomUUID(),first=await save(undefined,key);assert.equal(first.body.paymentPreference,'STAFF_KNET_LINK');
 await db.query("UPDATE orders SET whatsapp_details=whatsapp_details-'paymentPreference',customer_address=(customer_address::jsonb-'paymentPreference')::text WHERE order_number=$1",[first.body.id]);
 const before=await state(first.body.id),replayed=await save(undefined,key);assert.equal(replayed.status,201);assert.equal(replayed.body.paymentPreference,undefined);assert.deepEqual(await state(first.body.id),before);
 assert.equal((await save('STAFF_KNET_LINK',key)).status,409);assert.deepEqual(await state(first.body.id),before);
});
test('the configured WhatsApp store rejects new native cash orders while historical COD data remains intact',async()=>{
 const legacy=await save('STAFF_KNET_LINK');await db.query("UPDATE orders SET payment_method='COD',status='CONFIRMED',whatsapp_details='{}' WHERE order_number=$1",[legacy.body.id]);
 const before=await state(legacy.body.id),provider=process.env.PAYMENT_PROVIDER;
 try{process.env.PAYMENT_PROVIDER='whatsapp';const result=await request(app).post('/api/checkout').set('Origin','http://localhost:5173').send(checkout(watch.nativeId));assert.equal(result.status,409);assert.match(result.body.error.message,/WhatsApp/)}finally{process.env.PAYMENT_PROVIDER=provider}
 assert.deepEqual(await state(legacy.body.id),before);assert.equal(gatewayCalls,0);
});
