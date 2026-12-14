process.env.STOREFRONT_ENABLED='true';
const {test,before,after,mock}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');
const catalogue=require('../src/services/storefront-catalogue');
const headers=req=>req.set('Origin','http://localhost:5173').set('Host','localhost:5173');
const details={fullName:'Isolated stock buyer',phone:'+965 99999999',country:'Kuwait',city:'Kuwait City',area:'Test area',block:'1',street:'Test street',building:'1',consent:true};
let watch,variant,ownerCookie,csrf;
const order=()=>({details,requestKey:crypto.randomUUID(),saveDetails:true,items:[{productId:watch.id,variant:0,quantity:1,price:'0.001'}]});
async function footprint(){
 return {
  parent:(await db.query('SELECT id,stock_status,selling_price FROM products WHERE id=$1',[watch.nativeId])).rows[0],
  variant:(await db.query('SELECT id,stock_status,inventory_quantity,selling_price FROM product_variants WHERE id=$1',[variant.nativeId])).rows[0],
  orders:(await db.query('SELECT id,status,whatsapp_status,total_amount,quoted_total,inventory_reserved FROM orders ORDER BY id')).rows,
  counts:(await db.query('SELECT (SELECT COUNT(*)::int FROM order_items) items,(SELECT COUNT(*)::int FROM payments) payments,(SELECT COUNT(*)::int FROM customers) customers,(SELECT COUNT(*)::int FROM customer_addresses) addresses')).rows[0],
 };
}
before(async()=>{
 await setup();await require('../scripts/import-diamond.cjs').importCatalogue();
 watch=(await catalogue.load(true)).products.find(p=>p.id==='juste');variant=watch.variants[0];
 const login=await headers(request(app).post('/api/storefront/admin/login')).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});
 assert.equal(login.status,200);ownerCookie=login.headers['set-cookie'].find(value=>value.startsWith('dm_retail_owner=')).split(';')[0];csrf=login.body.csrf;
});
after(()=>db.pool.end());

test('direct WhatsApp checkout rejects a globally unavailable model with positive or untracked native finish stock',async()=>{
 for(const quantity of [5,null]){
  await db.query("UPDATE products SET stock_status='OUT_OF_STOCK' WHERE id=$1",[watch.nativeId]);
  await db.query("UPDATE product_variants SET stock_status='IN_STOCK',inventory_quantity=$2 WHERE id=$1",[variant.nativeId,quantity]);
  const current=(await catalogue.load(true)).products.find(p=>p.id===watch.id);
  assert.equal(current.stockStatus,'OUT_OF_STOCK');assert.equal(current.variants[0].stock,0);
  const original=await footprint();
  const response=await headers(request(app).post('/api/storefront/orders')).send(order());
  assert.equal(response.status,409,JSON.stringify(response.body));assert.deepEqual(await footprint(),original);
 }
});

test('model availability is authoritative independently of derived finish quantities before and after row locking',async()=>{
 await db.query("UPDATE products SET stock_status='IN_STOCK' WHERE id=$1",[watch.nativeId]);
 await db.query("UPDATE product_variants SET stock_status='IN_STOCK',inventory_quantity=5 WHERE id=$1",[variant.nativeId]);
 const load=catalogue.load;
 for(const rejectAt of [1,2]){
  let reads=0;
  const stub=mock.method(catalogue,'load',async(...args)=>{
   const result=await load(...args);reads++;
   if(reads===rejectAt){const model=result.products.find(p=>p.id===watch.id);model.stockStatus='OUT_OF_STOCK';model.variants[0].stock=5}
   return result;
  });
  try{
   const original=await footprint(),response=await headers(request(app).post('/api/storefront/orders')).send(order());
   assert.equal(response.status,409,JSON.stringify(response.body));assert.equal(reads,rejectAt);assert.deepEqual(await footprint(),original);
  }finally{stub.mock.restore()}
 }
});

test('manual payment cannot reserve positive or untracked finish stock after the model becomes unavailable',async()=>{
 for(const quantity of [5,null]){
  await db.query("UPDATE products SET stock_status='IN_STOCK' WHERE id=$1",[watch.nativeId]);
  await db.query("UPDATE product_variants SET stock_status='IN_STOCK',inventory_quantity=$2 WHERE id=$1",[variant.nativeId,quantity]);
  const saved=await headers(request(app).post('/api/storefront/orders')).send({...order(),saveDetails:false});assert.equal(saved.status,201,JSON.stringify(saved.body));
  await db.query("UPDATE products SET stock_status='OUT_OF_STOCK' WHERE id=$1",[watch.nativeId]);
  const original=await footprint();
  const payment=await headers(request(app).post('/api/storefront/admin/orders/'+saved.body.id)).set('Cookie',ownerCookie).set('X-CSRF-Token',csrf).send({status:'paid',quotedTotal:'10.000'});
  assert.equal(payment.status,409,JSON.stringify(payment.body));assert.deepEqual(await footprint(),original);
 }
});
