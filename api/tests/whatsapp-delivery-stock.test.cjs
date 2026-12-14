process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup,checkout}=require('./fixture.cjs');
const catalogue=require('../src/services/storefront-catalogue');
const headers=req=>req.set('Origin','http://localhost:5173').set('Host','localhost:5173');
const details={fullName:'Isolated delivery buyer',phone:'+965 99999999',country:'Kuwait',city:'Kuwait City',area:'Test area',block:'1',street:'Test street',building:'1',consent:true};
let watch,variants,variantIndices,cookie,csrf,adminToken;
const owner=(number,body)=>headers(request(app).post('/api/storefront/admin/orders/'+number)).set('Cookie',cookie).set('X-CSRF-Token',csrf).send(body);
const invoice=number=>headers(request(app).get('/api/storefront/admin/orders/'+number+'/invoice')).set('Cookie',cookie);
async function resetStock(){
 await db.query("UPDATE products SET status='ACTIVE',stock_status='IN_STOCK',deleted_at=NULL WHERE id=$1",[watch.nativeId]);
 await db.query("UPDATE product_variants SET status='ACTIVE',stock_status='IN_STOCK',inventory_quantity=100 WHERE id=ANY($1::int[])",[variants.map(v=>v.nativeId)]);
}
async function create(items=[{productId:watch.id,variant:variantIndices[0],quantity:2}]){
 const result=await headers(request(app).post('/api/storefront/orders')).send({details,requestKey:crypto.randomUUID(),saveDetails:false,items});
 assert.equal(result.status,201,JSON.stringify(result.body));return result.body;
}
async function state(number){
 const order=(await db.query('SELECT id,status,whatsapp_status,inventory_reserved,total_amount,quoted_total FROM orders WHERE order_number=$1',[number])).rows[0];
 return {
  order,
  items:(await db.query('SELECT variant_id,quantity,inventory_reserved_quantity,sku_at_purchase,image_at_purchase,price_at_purchase FROM order_items WHERE order_id=$1 ORDER BY id',[order.id])).rows,
  stock:(await db.query('SELECT id,inventory_quantity,stock_status FROM product_variants WHERE id=ANY($1::int[]) ORDER BY id',[variants.map(v=>v.nativeId)])).rows,
  payments:(await db.query('SELECT status,amount FROM payments WHERE order_id=$1 ORDER BY id',[order.id])).rows,
  history:(await db.query('SELECT new_status FROM order_status_history WHERE order_id=$1 ORDER BY id',[order.id])).rows,
 };
}
before(async()=>{
 adminToken=await setup();await require('../scripts/import-diamond.cjs').importCatalogue();
 watch=(await catalogue.load(true)).products.find(p=>p.id==='juste');variantIndices=watch.variants.flatMap((v,index)=>v.active?[index]:[]).slice(0,2);variants=variantIndices.map(index=>watch.variants[index]);
 assert.equal(variants.length,2);
 const login=await headers(request(app).post('/api/storefront/admin/login')).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});
 assert.equal(login.status,200);cookie=login.headers['set-cookie'].find(value=>value.startsWith('dm_retail_owner=')).split(';')[0];csrf=login.body.csrf;
});
after(()=>db.pool.end());

test('request and payment leave 100 units; confirmed delivery deducts two once and keeps the exact invoice snapshot',async()=>{
 await resetStock();const saved=await create();let current=await state(saved.id);
 assert.equal(current.stock[0].inventory_quantity,100);assert.equal(current.order.inventory_reserved,false);assert.equal(current.items[0].inventory_reserved_quantity,0);
 assert.equal((await invoice(saved.id)).status,409);
 for(let i=0;i<2;i++)assert.equal((await owner(saved.id,{status:'paid'})).status,200);
 current=await state(saved.id);assert.equal(current.order.status,'CONFIRMED');assert.equal(current.order.inventory_reserved,false);assert.equal(current.stock[0].inventory_quantity,100);assert.equal(current.items[0].inventory_reserved_quantity,0);assert.equal(current.payments.length,1);
 const paidInvoice=await invoice(saved.id);assert.equal(paidInvoice.status,200);assert.ok(paidInvoice.text.includes(current.items[0].sku_at_purchase));assert.ok(paidInvoice.text.includes(current.items[0].image_at_purchase));assert.ok(paidInvoice.text.includes(current.items[0].price_at_purchase));
 assert.equal((await owner(saved.id,{status:'fulfilled'})).status,200);
 current=await state(saved.id);assert.equal(current.order.status,'DELIVERED');assert.equal(current.order.inventory_reserved,true);assert.equal(current.stock[0].inventory_quantity,98);assert.equal(current.items[0].inventory_reserved_quantity,2);
 assert.equal((await owner(saved.id,{status:'fulfilled'})).status,200);
 const repeated=await state(saved.id);assert.equal(repeated.stock[0].inventory_quantity,98);assert.equal(repeated.payments.length,1);assert.deepEqual(repeated.items,current.items);assert.equal((await invoice(saved.id)).status,200);
});

test('short stock on one finish rolls back the entire delivery and a later retry deducts each finish once',async()=>{
 await resetStock();const saved=await create([{productId:watch.id,variant:variantIndices[0],quantity:2},{productId:watch.id,variant:variantIndices[1],quantity:2}]);
 assert.equal((await owner(saved.id,{status:'paid'})).status,200);
 await db.query('UPDATE product_variants SET inventory_quantity=1 WHERE id=$1',[variants[1].nativeId]);
 const original=await state(saved.id),failed=await owner(saved.id,{status:'fulfilled'});
 assert.equal(failed.status,409,JSON.stringify(failed.body));assert.deepEqual(await state(saved.id),original);
 await db.query('UPDATE product_variants SET inventory_quantity=100 WHERE id=$1',[variants[1].nativeId]);
 assert.equal((await owner(saved.id,{status:'fulfilled'})).status,200);
 const delivered=await state(saved.id);assert.deepEqual(delivered.stock.map(row=>row.inventory_quantity),[98,98]);assert.deepEqual(delivered.items.map(row=>row.inventory_reserved_quantity),[2,2]);
});

test('delivery rechecks current model and finish publication and availability without changing a paid order',async()=>{
 for(const unavailable of ["UPDATE products SET stock_status='OUT_OF_STOCK' WHERE id=$1","UPDATE products SET status='INACTIVE' WHERE id=$1","UPDATE product_variants SET stock_status='OUT_OF_STOCK' WHERE id=$1","UPDATE product_variants SET status='DRAFT' WHERE id=$1"]){
  await resetStock();const saved=await create();assert.equal((await owner(saved.id,{status:'paid'})).status,200);
  await db.query(unavailable,[unavailable.includes('product_variants')?variants[0].nativeId:watch.nativeId]);
  const original=await state(saved.id),result=await owner(saved.id,{status:'fulfilled'});
  assert.equal(result.status,409,JSON.stringify(result.body));assert.deepEqual(await state(saved.id),original);
 }
});

test('legacy paid orders with inventory already deducted can be delivered without deducting again, including last units',async()=>{
 for(const remaining of [98,0]){
  await resetStock();const saved=await create();assert.equal((await owner(saved.id,{status:'paid'})).status,200);
  const current=await state(saved.id);
  await db.query('UPDATE orders SET inventory_reserved=true WHERE id=$1',[current.order.id]);
  await db.query('UPDATE order_items SET inventory_reserved_quantity=quantity WHERE order_id=$1',[current.order.id]);
  await db.query("UPDATE product_variants SET inventory_quantity=$2,stock_status=CASE WHEN $2=0 THEN 'OUT_OF_STOCK' ELSE 'IN_STOCK' END WHERE id=$1",[variants[0].nativeId,remaining]);
  for(let i=0;i<2;i++)assert.equal((await owner(saved.id,{status:'fulfilled'})).status,200);
  const delivered=await state(saved.id);assert.equal(delivered.order.status,'DELIVERED');assert.equal(delivered.stock[0].inventory_quantity,remaining);assert.equal(delivered.items[0].inventory_reserved_quantity,2);assert.equal(delivered.payments.length,1);
 }
});

test('unpaid cancellation never deducts and the existing paid cancellation restriction remains',async()=>{
 await resetStock();const unpaid=await create();assert.equal((await owner(unpaid.id,{status:'cancelled'})).status,200);
 let current=await state(unpaid.id);assert.equal(current.stock[0].inventory_quantity,100);assert.equal(current.order.inventory_reserved,false);assert.equal(current.items[0].inventory_reserved_quantity,0);assert.equal(current.payments.length,0);
 const paid=await create();assert.equal((await owner(paid.id,{status:'paid'})).status,200);current=await state(paid.id);
 assert.equal((await owner(paid.id,{status:'cancelled'})).status,409);assert.deepEqual(await state(paid.id),current);
});

test('native admin transitions cannot bypass WhatsApp delivery and the manual owner control remains usable',async()=>{
 await resetStock();const saved=await create();assert.equal((await owner(saved.id,{status:'paid'})).status,200);const original=await state(saved.id);
 for(const status of ['OUT_FOR_DELIVERY','DELIVERED','CANCELLED']){
  const response=await request(app).patch('/api/admin/orders/'+original.order.id+'/status').set('Authorization','Bearer '+adminToken).send({status});
  assert.equal(response.status,409,JSON.stringify(response.body));assert.match(response.body.error.message,/WhatsApp order controls/);assert.deepEqual(await state(saved.id),original);
 }
 assert.equal((await owner(saved.id,{status:'fulfilled'})).status,200);assert.equal((await state(saved.id)).stock[0].inventory_quantity,98);
});

test('manual WhatsApp provider rejects generic checkout before it creates an order or reserves stock',async()=>{
 await resetStock();const previous=process.env.PAYMENT_PROVIDER,orders=(await db.query('SELECT COUNT(*)::int n FROM orders')).rows[0].n,stock=(await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[variants[0].nativeId])).rows[0].inventory_quantity;
 process.env.PAYMENT_PROVIDER='whatsapp';
 try{
  for(const payment_method of ['COD','ONLINE']){
   const response=await request(app).post('/api/checkout').send(checkout(watch.nativeId,{payment_method,items:[{productId:watch.nativeId,variantId:variants[0].nativeId,qty:2}]}));
   assert.equal(response.status,409,JSON.stringify(response.body));assert.match(response.body.error.message,/WhatsApp order request/);
  }
  assert.equal((await db.query('SELECT COUNT(*)::int n FROM orders')).rows[0].n,orders);assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[variants[0].nativeId])).rows[0].inventory_quantity,stock);
 }finally{process.env.PAYMENT_PROVIDER=previous}
});
