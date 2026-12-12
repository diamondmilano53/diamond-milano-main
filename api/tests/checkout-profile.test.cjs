process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');
const headers=r=>r.set('Origin','http://localhost:5173').set('Host','localhost:5173');
const details={fullName:'Checkout Customer',phone:'+965 99999999',email:'buyer@example.invalid',country:'Kuwait',city:'Kuwait City',area:'Mubarakiya',block:'1',street:'Market Street',building:'21',floor:'2',unit:'3',notes:'Near the entrance',consent:true};
const body=()=>({details:{...details},items:[{productId:'rettangolo',variant:0,quantity:1}],saveDetails:true,requestKey:crypto.randomUUID()});
let ownerCookie,csrf,firstOrder,customerId,agent;
const owner=(method,url,data)=>headers(request(app)[method]('/api/storefront/admin'+url)).set('Cookie',ownerCookie).set('X-CSRF-Token',csrf).send(data);
before(async()=>{await setup();await require('../scripts/import-diamond.cjs').importCatalogue();const login=await headers(request(app).post('/api/storefront/admin/login')).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});ownerCookie=login.headers['set-cookie'][0].split(';')[0];csrf=login.body.csrf});
after(()=>db.pool.end());
test('checkout creates a private account, remembers its address and retries without duplicating the request',async()=>{
 agent=request.agent(app);await agent.get('/api/storefront/auth/session');const payload=body();
 const saved=await headers(agent.post('/api/storefront/orders')).send(payload);assert.equal(saved.status,201,JSON.stringify(saved.body));firstOrder=saved.body;
 assert.match(firstOrder.items[0].productPath,/sku=DM-004-01$/);assert.ok(firstOrder.items[0].image);
 const cookie=saved.headers['set-cookie'].find(v=>v.startsWith('ecommerce_customer='));assert.match(cookie,/HttpOnly/);assert.match(cookie,/Max-Age=2592000/);
 const profile=await agent.get('/api/account/me');assert.equal(profile.status,200);customerId=profile.body.customer.id;assert.equal(profile.body.customer.checkout_account,true);assert.equal(profile.body.customer.email,null);assert.equal(profile.body.address.street,details.street);assert.equal(profile.body.address.apartment,'3');assert.equal(profile.body.customer.contact_email,details.email);
 const retry=await headers(agent.post('/api/storefront/orders')).send(payload);assert.equal(retry.status,201,JSON.stringify(retry.body));assert.equal(retry.body.id,firstOrder.id);
 for(const route of ['/api/account/orders/','/api/orders/']){
  const response=await agent.get(route+firstOrder.id);
  assert.equal(response.status,200);
  assert.equal(response.body.order.order_number,firstOrder.id);
  assert.equal(Object.hasOwn(response.body.order,'owner_note'),false);
 }
 assert.equal((await agent.get('/api/account/orders')).body.length,1);
 assert.equal((await db.query('SELECT COUNT(*)::int n FROM customers WHERE id=$1',[customerId])).rows[0].n,1);
});
test('the same phone or email on another device cannot claim an existing customer account',async()=>{
 const other=request.agent(app);await other.get('/api/storefront/auth/session');const saved=await headers(other.post('/api/storefront/orders')).send(body());assert.equal(saved.status,201,JSON.stringify(saved.body));
 const profile=(await other.get('/api/account/me')).body;assert.notEqual(profile.customer.id,customerId);
 const history=(await other.get('/api/account/orders')).body;assert.equal(history.length,1);assert.notEqual(history[0].order_number,firstOrder.id);
 assert.equal((await other.get('/api/account/orders/'+firstOrder.id)).status,404);
 assert.equal((await headers(other.post('/api/storefront/auth/login')).send({username:details.phone,password:details.phone})).status,400);
});
test('saving details is optional and customer credentials remain an explicit choice',async()=>{
 const guest=request.agent(app);await guest.get('/api/storefront/auth/session');const payload=body();payload.saveDetails=false;
 assert.equal((await headers(guest.post('/api/storefront/orders')).send(payload)).status,201);assert.equal((await guest.get('/api/account/me')).status,401);
 assert.equal((await headers(agent.post('/api/account/sign-in')).send({email:'new-buyer@example.invalid',password:' '})).status,400);
 const login=await headers(agent.post('/api/account/sign-in')).send({email:'new-buyer@example.invalid',password:'x'});assert.equal(login.status,200,JSON.stringify(login.body));assert.equal(login.body.customer.checkout_account,false);
 assert.equal((await headers(agent.post('/api/auth/logout')).send({})).status,200);
 assert.equal((await agent.get('/api/storefront/auth/session')).body.kind,null);
 assert.equal((await headers(agent.post('/api/storefront/auth/login')).send({username:'new-buyer@example.invalid',password:'x'})).status,200);
 assert.equal((await agent.get('/api/account/me')).body.address.street,details.street);
});
test('paid invoices contain immutable exact-finish photographs and links and require an owner session',async()=>{
 assert.equal((await request(app).get('/api/storefront/admin/orders/'+firstOrder.id+'/invoice')).status,401);
 assert.equal((await owner('get','/orders/'+firstOrder.id+'/invoice')).status,409);
 assert.equal((await owner('post','/orders/'+firstOrder.id,{status:'paid',quotedTotal:'10.000'})).status,200);
 assert.equal((await owner('post','/orders/'+firstOrder.id,{status:'fulfilled',quotedTotal:'10.000'})).status,200);
 const invoice=await owner('get','/orders/'+firstOrder.id+'/invoice');assert.equal(invoice.status,200,invoice.text);assert.match(invoice.headers['content-type'],/text\/html/);
 assert.ok(invoice.text.includes(firstOrder.items[0].image));assert.ok(invoice.text.includes('sku=DM-004-01'));assert.ok(invoice.text.includes('INV-'+firstOrder.id));assert.ok(invoice.text.includes('KWD 10.000'));assert.ok(invoice.text.includes('Shop No. 21'));assert.ok(invoice.text.includes('+96567795741'));assert.ok(!invoice.text.includes('95536453'));
 assert.ok(invoice.text.includes('Floor / الدور 2'));assert.ok(invoice.text.includes('Unit / الوحدة 3'));
 const order=(await db.query('SELECT store_at_purchase FROM orders WHERE order_number=$1',[firstOrder.id])).rows[0];assert.equal(order.store_at_purchase.shopNumber,'21');
});

test('invoice image snapshots cannot be removed by media cleanup',async()=>{
 const id=crypto.randomUUID(),url='https://media.example.invalid/invoice-only.webp';
 await db.query("INSERT INTO media_assets(id,url,provider,public_id,width,height,bytes,purpose,admin_id) VALUES($1,$2,'mock',$3,100,100,100,'product',1)",[id,url,id]);
 await db.query('UPDATE order_items SET image_at_purchase=$2 WHERE order_id=$1',[firstOrder.nativeId,url]);
 await assert.rejects(()=>require('../src/services/media').remove(id),{status:409});
 await db.query('UPDATE order_items SET image_at_purchase=$2 WHERE order_id=$1',[firstOrder.nativeId,firstOrder.items[0].image]);
 await db.query('DELETE FROM media_assets WHERE id=$1',[id]);
});
test('gift messages remain on the order and do not carry into a saved delivery address',async()=>{
 const payload=body();payload.details.notes='Delivery note | Gift message: Happy birthday';payload.profileNotes='Delivery note';
 const saved=await headers(agent.post('/api/storefront/orders')).send(payload);assert.equal(saved.status,201,JSON.stringify(saved.body));
 assert.match(saved.body.details.notes,/Happy birthday/);assert.equal((await agent.get('/api/account/me')).body.address.notes,'Delivery note');
});
