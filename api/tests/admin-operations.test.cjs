process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');
const auth=require('../src/middleware/auth'),session=require('../src/services/storefront-session');
const prefix='/api/storefront/admin/control';
const roles={};let productId,variantId,registered,device,accountOrder,guestOrder,redactedGuest;
function get(path,role='SUPER_ADMIN'){return request(app).get(prefix+path).set('Authorization','Bearer '+roles[role].token)}
function post(path,body,role='SUPER_ADMIN'){const value=roles[role];return request(app).post(path.startsWith('/api/')?path:prefix+path).set('Origin','http://localhost:5173').set('Host','localhost:5173').set('Cookie',session.name+'='+value.token).set('X-CSRF-Token',session.csrf(value.token)).send(body)}
const sensitive={name:'PRIVATE buyer',phone:'+96599998888',email:'private-buyer@example.invalid',street:'PRIVATE street'};
async function order(label,{customerId=null,status='awaiting-whatsapp',payment='WHATSAPP',redacted=false,quoted=null,items=false}={}){
 const row=(await db.query(`INSERT INTO orders(order_number,customer_id,customer_name,customer_phone,customer_email,customer_address,currency,status,payment_method,total_amount,subtotal,delivery_fee,idempotency_key,checkout_fingerprint,tracking_token_hash,whatsapp_details,whatsapp_status,pricing_pending,quoted_total,customer_details_deleted_at)
 VALUES($1,$2,$3,$4,$5,$6,'KWD',$7,$8,'20.000','20.000',0,$9,'fixture','fixture',$10,$11,false,$12,$13) RETURNING *`,['OPS-'+label,customerId,sensitive.name,sensitive.phone,sensitive.email,sensitive.street,status==='fulfilled'?'DELIVERED':status==='paid'?'CONFIRMED':'PENDING_PAYMENT',payment,crypto.randomUUID(),JSON.stringify({fullName:sensitive.name,phone:sensitive.phone,street:sensitive.street,area:'Test area'}),status,quoted,redacted?new Date():null])).rows[0];
 if(items)await db.query("INSERT INTO order_items(order_id,product_id,variant_id,quantity,price_at_purchase,product_name_en,sku_at_purchase,image_at_purchase,product_path_at_purchase) VALUES($1,$2,$3,2,'10.000','Operations fixture watch','DM-OPS-01','https://media.example.invalid/operations.webp','/watches/operations-fixture?sku=DM-OPS-01')",[row.id,productId,variantId]);
 return row;
}
async function audit(action){return(await db.query('SELECT admin_id,action,entity_id,details FROM admin_audit_log WHERE action=$1 ORDER BY id',[action])).rows}
async function listed(number){return(await request(app).get('/api/storefront/admin/orders').set('Authorization','Bearer '+roles.SUPER_ADMIN.token)).body.orders.find(row=>row.id===number)}
async function stock(){return(await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[variantId])).rows[0].inventory_quantity}
before(async()=>{
 await setup();for(const role of ['SUPER_ADMIN','ADMIN','CATALOG_MANAGER','ORDER_MANAGER']){
  const user=role==='SUPER_ADMIN'?(await db.query("SELECT * FROM admin_users WHERE role='SUPER_ADMIN'")).rows[0]:(await db.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',[role,role.toLowerCase()+'@example.invalid','isolated-hash',role])).rows[0];roles[role]={user,token:auth.issue(user,'admin')};
 }
 registered=(await db.query("INSERT INTO customers(name,email,phone,password_hash) VALUES('Registered fixture','registered@example.invalid',$1,'fixture-hash') RETURNING id",[sensitive.phone])).rows[0].id;
 device=(await db.query("INSERT INTO customers(name,email,phone,password_hash,checkout_account) VALUES('Device fixture','device@checkout.invalid',$1,'',true) RETURNING id",[sensitive.phone])).rows[0].id;
 for(const [id,isDefault,street]of [[registered,false,'Latest secondary'],[registered,true,'Default saved street'],[device,true,'Device saved street']])await db.query("INSERT INTO customer_addresses(customer_id,country,area,street,is_default) VALUES($1,'Kuwait','Test area',$2,$3)",[id,street,isDefault]);
 accountOrder=await order('ACCOUNT',{customerId:registered,status:'confirmed',quoted:'20.000'});guestOrder=await order('GUEST');redactedGuest=await order('REDACTED',{redacted:true});await order('DEVICE',{customerId:device,status:'paid',quoted:'20.000'});
 const category=(await db.query("INSERT INTO categories(name_en,slug) VALUES('Operations fixture','operations-fixture') RETURNING id")).rows[0].id;
 productId=(await db.query("INSERT INTO products(source_url,source_identity_hash,sku,slug,name_en,category_id,selling_price,currency,status,stock_status,variants_enabled) VALUES('ops-fixture','ops-fixture','DM-OPS','operations-fixture','Fixture',$1,'10.000','KWD','ACTIVE','IN_STOCK',true) RETURNING id",[category])).rows[0].id;
 variantId=(await db.query("INSERT INTO product_variants(product_id,name_en,name_ar,sku,status,stock_status,inventory_quantity,selling_price,image_url) VALUES($1,'Fixture','تجريبي','DM-OPS-01','ACTIVE','IN_STOCK',100,'10.000','https://media.example.invalid/operations.webp') RETURNING id",[productId])).rows[0].id;
});
after(()=>db.pool.end());

test('customer profiles use exact saved identity, not shared phone numbers, and show the default saved address',async()=>{
 const response=await get('/buyer-profile/account:'+registered,'ORDER_MANAGER');assert.equal(response.status,200,JSON.stringify(response.body));assert.equal(response.body.identity,'account:'+registered);assert.equal(response.body.customerType,'registered');assert.equal(response.body.contact.email,'registered@example.invalid');assert.equal(response.body.address.street,'Default saved street');assert.deepEqual(response.body.orders.map(row=>row.id),[accountOrder.order_number]);assert.equal(response.body.summary.requests,1);assert.equal(response.body.summary.agreed_value,'20.000');assert.match(response.body.summary.scope,/not collected revenue/);assert.match(response.headers['cache-control'],/no-store/);
 const guest=await get('/buyer-profile/guest-order:'+guestOrder.id,'ORDER_MANAGER');assert.equal(guest.status,200);assert.equal(guest.body.customerType,'guest');assert.deepEqual(guest.body.orders.map(row=>row.id),[guestOrder.order_number]);assert.equal(guest.body.address.street,sensitive.street);
 const checkout=await get('/buyer-profile/account:'+device);assert.equal(checkout.status,200);assert.equal(checkout.body.customerType,'device-account');assert.equal(checkout.body.contact.email,'');assert.equal(checkout.body.address.street,'Device saved street');
 const events=await audit('customer.profile.view');assert.ok(events.length>=3);assert.ok(events.every(row=>Object.keys(row.details).length===0));assert.ok(!JSON.stringify(events).includes(sensitive.phone));
});

test('profile routes reject invalid, absent, assigned and redacted guest identities; catalogue staff cannot read customers',async()=>{
 for(const identity of ['account:0','account:-1','account:1.2','account:abc','phone:'+sensitive.phone])assert.equal((await get('/buyer-profile/'+encodeURIComponent(identity))).status,400,identity);
 for(const identity of ['account:999999','guest-order:'+accountOrder.id,'guest-order:'+redactedGuest.id])assert.equal((await get('/buyer-profile/'+identity)).status,404,identity);
 assert.equal((await get('/buyer-profile/account:'+registered,'CATALOG_MANAGER')).status,403);assert.equal((await request(app).get(prefix+'/buyer-profile/account:'+registered)).status,401);
});

test('export audit is bounded, role scoped and does not save arbitrary personal fields from the request',async()=>{
 for(const rows of [-1,501,1.5,'1'])assert.equal((await post('/record-export',{workspace:'orders',rows})).status,400);
 assert.equal((await post('/record-export',{workspace:'payments',rows:1})).status,403);assert.equal((await post('/record-export',{workspace:'audit',rows:1},'ADMIN')).status,403);assert.equal((await post('/record-export',{workspace:'orders',rows:1},'CATALOG_MANAGER')).status,403);
 for(const [workspace,role]of [['orders','ORDER_MANAGER'],['customers','ORDER_MANAGER'],['returns','ORDER_MANAGER'],['audit','SUPER_ADMIN']])assert.equal((await post('/record-export',{workspace,rows:2,email:sensitive.email,phone:sensitive.phone,filters:{customer:sensitive.name}},role)).status,200);
 const events=await audit('workspace.export');assert.equal(events.length,4);assert.ok(events.every(row=>row.details.rows===2&&Object.keys(row.details).length===2));for(const text of Object.values(sensitive))assert.ok(!JSON.stringify(events).includes(text));
 const noCsrf=await request(app).post(prefix+'/record-export').set('Origin','http://localhost:5173').set('Cookie',session.name+'='+roles.SUPER_ADMIN.token).send({workspace:'orders',rows:1});assert.equal(noCsrf.status,403);
});

test('deliberate WhatsApp contact selection is deduplicated per exact order and logs no customer contact data or delivery claim',async()=>{
 const key=crypto.randomUUID();for(let i=0;i<2;i++)assert.equal((await post('/order-contact/'+guestOrder.order_number,{channel:'whatsapp',requestKey:key},'ORDER_MANAGER')).status,200);
 assert.equal((await post('/order-contact/'+accountOrder.order_number,{channel:'whatsapp',requestKey:key},'ORDER_MANAGER')).status,200);
 const events=await audit('order.contact.selected');assert.equal(events.length,2);assert.deepEqual(new Set(events.map(row=>row.entity_id)),new Set([String(guestOrder.id),String(accountOrder.id)]));assert.ok(events.every(row=>row.details.requestKey===key&&row.details.channel==='whatsapp'&&/not verified/.test(row.details.scope)));for(const text of Object.values(sensitive))assert.ok(!JSON.stringify(events).includes(text));
 assert.equal((await post('/order-contact/'+guestOrder.order_number,{channel:'email',requestKey:key})).status,400);assert.equal((await post('/order-contact/'+guestOrder.order_number,{channel:'whatsapp',requestKey:'bad'})).status,400);
 assert.equal((await post('/order-contact/'+guestOrder.order_number,{channel:'whatsapp',requestKey:crypto.randomUUID()},'CATALOG_MANAGER')).status,403);
 const native=await order('NATIVE',{payment:'COD'});for(const number of [native.order_number,redactedGuest.order_number,'MISSING'])assert.equal((await post('/order-contact/'+number,{channel:'whatsapp',requestKey:crypto.randomUUID()})).status,404);
});

test('order revisions reject stale payment edits atomically while the existing explicit payment attestation remains one record',async()=>{
 const saved=await order('CAS',{items:true}),original=await listed(saved.order_number);assert.match(original.revision,/^[a-f0-9]{64}$/);assert.equal(original.collectionState,'pending');assert.equal(original.deliveryState,'unfulfilled');
 assert.equal((await post('/api/storefront/admin/orders/'+saved.order_number,{status:'confirmed',note:'First staff edit',expectedRevision:original.revision,deliveryConfirmed:true})).status,200);
 const current=await listed(saved.order_number);assert.notEqual(current.revision,original.revision);assert.equal(current.deliveryState,'unfulfilled');
 const stale=await post('/api/storefront/admin/orders/'+saved.order_number,{status:'paid',quotedTotal:'20.000',expectedRevision:original.revision,collectionVerified:true});assert.equal(stale.status,409,JSON.stringify(stale.body));assert.equal((await db.query('SELECT COUNT(*)::int n FROM payments WHERE order_id=$1',[saved.id])).rows[0].n,0);assert.equal(await stock(),100);
 const paid=await post('/api/storefront/admin/orders/'+saved.order_number,{status:'paid',quotedTotal:'20.000',expectedRevision:current.revision,collectionVerified:true});assert.equal(paid.status,200,JSON.stringify(paid.body));assert.equal((await listed(saved.order_number)).collectionState,'operator-attested');assert.equal(await stock(),100);
 assert.equal((await post('/api/storefront/admin/orders/'+saved.order_number,{status:'paid',collectionVerified:true})).status,200);assert.equal((await db.query('SELECT COUNT(*)::int n FROM payments WHERE order_id=$1',[saved.id])).rows[0].n,1);
 const events=(await audit('whatsapp.request.update')).filter(row=>row.entity_id===String(saved.id));assert.equal(events[0].details.deliveryConfirmed,undefined);assert.equal(events.find(row=>row.details.status==='paid').details.fundsManuallyVerified,true);
});

test('legacy paid and fulfilled labels remain unverified; explicit delivery attestation changes evidence without deducting stock twice',async()=>{
 const legacyPaid=await listed('OPS-DEVICE');assert.equal(legacyPaid.collectionState,'legacy-paid-unverified');assert.equal(legacyPaid.deliveryState,'unfulfilled');
 const legacy=await order('LEGACY-FULFILLED',{status:'fulfilled',quoted:'20.000'});assert.equal((await listed(legacy.order_number)).collectionState,'legacy-paid-unverified');assert.equal((await listed(legacy.order_number)).deliveryState,'legacy-fulfilled');
 const saved=(await db.query("SELECT * FROM orders WHERE order_number='OPS-CAS'")).rows[0];
 let response=await post('/api/storefront/admin/orders/'+saved.order_number,{status:'fulfilled'});assert.equal(response.status,200,JSON.stringify(response.body));assert.equal(await stock(),98);assert.equal((await listed(saved.order_number)).deliveryState,'legacy-fulfilled');
 const beforeProof=await listed(saved.order_number);response=await post('/api/storefront/admin/orders/'+saved.order_number,{status:'fulfilled',expectedRevision:beforeProof.revision,deliveryConfirmed:true});assert.equal(response.status,200);assert.equal(await stock(),98);const delivered=await listed(saved.order_number);assert.equal(delivered.collectionState,'operator-attested');assert.equal(delivered.deliveryState,'delivered');
 const proof=await get('/order-history/'+saved.order_number,'ORDER_MANAGER');assert.equal(proof.status,200);assert.equal(proof.body.deliveryEvidence.state,'operator-attested');assert.equal(proof.body.collectionEvidence.state,'operator-attested');
 assert.equal((await post('/api/storefront/admin/orders/'+saved.order_number,{status:'fulfilled',deliveryConfirmed:true})).status,200);assert.equal(await stock(),98);
 assert.equal((await post('/api/storefront/admin/orders/'+saved.order_number,{status:'fulfilled',expectedRevision:beforeProof.revision,deliveryConfirmed:true})).status,409);assert.equal(await stock(),98);
});
