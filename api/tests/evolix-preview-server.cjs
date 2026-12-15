/*
 * Isolated, disposable admin redesign preview. Not imported by production startup.
 * Run from the repository root: node api/tests/evolix-preview-server.cjs
 * Open http://127.0.0.1:5195/__preview/admin?role=owner (super/catalogue/orders also).
 * Every record and session is synthetic; restarting destroys the in-memory database.
 */
'use strict';
const crypto=require('node:crypto'),path=require('node:path');
if(process.env.NODE_ENV&&process.env.NODE_ENV!=='test')throw Error('This isolated preview requires NODE_ENV=test.');
if(process.env.DATABASE_URL&&process.env.DATABASE_URL!=='pglite:memory')throw Error('This isolated preview only accepts DATABASE_URL=pglite:memory.');
const frontend=new URL(process.env.EVOLIX_PREVIEW_FRONTEND_URL||'http://127.0.0.1:54960');
if(frontend.protocol!=='http:'||frontend.hostname!=='127.0.0.1'||frontend.username||frontend.password||frontend.pathname!=='/'||frontend.search||frontend.hash)throw Error('The preview frontend must be an HTTP loopback origin.');
const port=Number(process.env.EVOLIX_PREVIEW_PORT||5195),origin='http://127.0.0.1:'+port;
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Choose an unprivileged preview port.');
Object.assign(process.env,{
 NODE_ENV:'test',ECOMMERCE_CONFIG_ACK:'true',STOREFRONT_ENABLED:'true',DATABASE_URL:'pglite:memory',
 ADMIN_JWT_SECRET:crypto.randomBytes(48).toString('hex'),CUSTOMER_JWT_SECRET:crypto.randomBytes(48).toString('hex'),ORDER_TRACKING_SECRET:crypto.randomBytes(48).toString('hex'),
 MEDIA_PROVIDER:'local',PAYMENT_PROVIDER:'mock',PAYMENT_MODE:'test',STORE_CURRENCY:'KWD',CURRENCY_DECIMALS:'3',ORDER_PREFIX:'PREVIEW-',
 PUBLIC_API_URL:origin,FRONTEND_URL:frontend.origin,ALLOWED_ORIGINS:[frontend.origin,origin].join(','),TRUST_PROXY:'0',COOKIE_SAME_SITE:'strict'
});
const db=require('../src/db'),passwords=require('../src/services/passwords'),settings=require('../src/services/commerce-settings');
const catalogue=require('../src/services/storefront-catalogue'),orders=require('../src/services/whatsapp-orders');
const preview={synthetic:true,label:'Isolated preview · synthetic data',database:'PGlite memory',production:false};
const identities=[['super','SUPER_ADMIN','Synthetic system administrator'],['owner','ADMIN','Synthetic owner'],['catalogue','CATALOG_MANAGER','Synthetic catalogue staff'],['orders','ORDER_MANAGER','Synthetic order staff'],['content','CONTENT_MANAGER','Synthetic content staff']];
const users=new Map();
const fixtureDetails=(index,name)=>({
 consent:true,fullName:name||'Synthetic guest buyer '+String(index).padStart(2,'0'),phone:'+96500000000',email:'synthetic-buyer-'+index+'@example.invalid',
 country:'Kuwait',city:'Synthetic Kuwait City',area:'Preview area',block:'0',street:'Synthetic preview street',building:'0',floor:'0',unit:'0',postal:'',
 notes:'SYNTHETIC PREVIEW ONLY. No customer, delivery or message is real.'
});
async function shiftOrder(order,days){
 // Preserve matching transaction timestamps in the real manual-payment evidence.
 for(const table of ['orders','payments','order_status_history']){
  const idColumn=table==='orders'?'id':'order_id';
  await db.query(`UPDATE ${table} SET created_at=created_at-$2*INTERVAL '1 day'${table==='order_status_history'?'':",updated_at=updated_at-$2*INTERVAL '1 day'"} WHERE ${idColumn}=$1`,[order.nativeId,days]);
 }
 await db.query("UPDATE admin_audit_log SET created_at=created_at-$2*INTERVAL '1 day' WHERE entity_id=$1 AND action='whatsapp.request.update'",[String(order.nativeId),days]);
}
async function fixtures(){
 await require('../scripts/migrate.cjs').migrate(db);
 await require('../scripts/import-diamond.cjs').importCatalogue();
 // This process has already enforced an ephemeral in-memory database. Seed only
 // its synthetic quantities; no production stock initializer is part of this UI.
 const seeded=await db.query("UPDATE product_variants SET inventory_quantity=100,stock_status='IN_STOCK' WHERE status='ACTIVE' RETURNING id");
 if(seeded.rows.length!==172)throw Error('The disposable catalogue did not reconcile.');
 for(const [key,role,name] of identities){
  const hash=await passwords.hash(process.env.EVOLIX_PREVIEW_LOGIN_PASSWORD||crypto.randomBytes(36).toString('base64url'));
  const user=(await db.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',[name,'preview-'+key+'@example.invalid',hash,role])).rows[0];users.set(key,user);
 }
 const registered=[];
 for(let index=1;index<=3;index++)registered.push((await db.query("INSERT INTO customers(name,email,phone,password_hash,profile_completed) VALUES($1,$2,'+96500000000',$3,true) RETURNING *",['Synthetic registered buyer '+index,'synthetic-registered-'+index+'@example.invalid',await passwords.hash(crypto.randomBytes(36).toString('base64url'))])).rows[0]);
 const source=await catalogue.load(true),finishes=source.products.flatMap(product=>product.variants.map((variant,index)=>({product,variant,index}))).filter(row=>row.product.published&&row.variant.active);
 if(finishes.length!==172)throw Error('Expected exactly 172 active finishes in the disposable preview.');
 const definitions=[
  ['awaiting-whatsapp',0],['confirmed',0],['paid',0],['fulfilled',1],['awaiting-payment',1],['cancelled',2],
  ['confirmed',2],['fulfilled',3],['awaiting-whatsapp',4],['paid',5],['fulfilled',6],['cancelled',7],
  ['confirmed',8],['paid',10],['awaiting-payment',14],['fulfilled',16],['confirmed',21],['awaiting-whatsapp',25]
 ];
 const created=[];
 for(let index=0;index<definitions.length;index++){
  const [status,days]=definitions[index],selected=finishes[(index*7)%finishes.length];
  const customer=index%3===0?registered[Math.floor(index/3)%registered.length]:null,saveDetails=index%3===1;
  const order=await orders.create({requestKey:crypto.randomUUID(),details:fixtureDetails(index+1,customer?.name),saveDetails,
   items:[{productId:selected.product.id,variant:selected.index,quantity:index%4===0?2:1}]},customer?.id||null,saveDetails?crypto.randomBytes(32).toString('hex'):null);
  if(status!=='awaiting-whatsapp'){
   if(status==='paid'||status==='fulfilled')await orders.update(order.id,{status:'confirmed',note:'Synthetic confirmation fixture.'},users.get('owner').id);
   await orders.update(order.id,{status:status==='fulfilled'?'paid':status,note:'SYNTHETIC PREVIEW ONLY.'},users.get('owner').id);
   if(status==='fulfilled')await orders.update(order.id,{status:'fulfilled',note:'Synthetic delivery fixture. No physical delivery.'},users.get('owner').id);
  }
  await shiftOrder(order,days);created.push(order);
 }
 // A deliberately legacy label has no payment/history/audit attestation. The report must flag it.
 const legacy=await orders.create({requestKey:crypto.randomUUID(),details:fixtureDetails(40,'Synthetic legacy buyer'),items:[{productId:finishes[0].product.id,variant:finishes[0].index,quantity:1}]});
 await db.query("UPDATE orders SET whatsapp_status='paid',status='CONFIRMED',quoted_total=subtotal,owner_note='Synthetic legacy paid label without payment attestation.' WHERE id=$1",[legacy.nativeId]);
 await shiftOrder(legacy,2);
 // Preserve an unpriced placement snapshot without changing any current catalogue price.
 const selected=finishes.at(-1),prior=(await db.query('SELECT price_on_request,selling_price FROM product_variants WHERE id=$1',[selected.variant.nativeId])).rows[0];
 let unpriced;
 try{
  await db.query('UPDATE product_variants SET price_on_request=true WHERE id=$1',[selected.variant.nativeId]);
  unpriced=await orders.create({requestKey:crypto.randomUUID(),details:fixtureDetails(41,'Synthetic unpriced buyer'),items:[{productId:selected.product.id,variant:selected.index,quantity:1}]});
 }finally{await db.query('UPDATE product_variants SET price_on_request=$2,selling_price=$3 WHERE id=$1',[selected.variant.nativeId,prior.price_on_request,prior.selling_price]);}
 if(unpriced.total!==null)throw Error('The unpriced synthetic order lost its unknown-price snapshot.');
 await shiftOrder(unpriced,1);
 const returned=created[3],line=(await db.query('SELECT product_id,variant_id FROM order_items WHERE order_id=$1 ORDER BY id LIMIT 1',[returned.nativeId])).rows[0];
 const request=(await db.query("INSERT INTO return_requests(order_id,reason,reason_code,items,status) VALUES($1,'Synthetic return fixture; no customer action.','OTHER',$2,'REQUESTED') RETURNING id",[returned.nativeId,JSON.stringify([{product_id:line.product_id,variant_id:line.variant_id,quantity:1}])])).rows[0];
 await db.query("INSERT INTO return_history(return_id,status,note,admin_id) VALUES($1,'REQUESTED','Synthetic preview fixture',$2)",[request.id,users.get('owner').id]);
 await settings.setSettings('storefront_analytics',{enabled:true});
 for(let day=0;day<28;day++)for(let session=0;session<3+day%5;session++){
  const sessionId=crypto.randomUUID(),paths=['/','/collection','/watches/'+finishes[(day+session)%finishes.length].product.slug];
  if(session%2===0)paths.push('/cart');
  for(const pagePath of paths)await db.query("INSERT INTO storefront_visits(session_id,path,created_at) VALUES($1,$2,NOW()-$3*INTERVAL '1 day'-$4*INTERVAL '1 hour')",[sessionId,pagePath,day,session]);
 }
 await settings.audit(users.get('super').id,'preview.synthetic.seed','isolated-memory',{orders:created.length+2,customers:'synthetic',baselineSkus:172});
 const proof=await require('../src/services/admin-reporting').reporting({range:'last30'});
 if(!proof.current.collections.count||proof.coverage.collections.excludedLegacyLabels!==1||proof.current.placed.pricedCount===proof.current.placed.count)throw Error('Synthetic reporting fixtures did not reconcile.');
 return {models:source.products.length,activeFinishes:finishes.length,orders:created.length+2,manualAttestations:proof.current.collections.count,legacyPaidUnverified:proof.coverage.collections.excludedLegacyLabels,unpricedPlacements:proof.current.placed.count-proof.current.placed.pricedCount};
}
function loopback(req,res,next){
 const address=req.socket.remoteAddress,host=String(req.headers.host||'').split(':')[0];
 if(process.env.NODE_ENV!=='test'||process.env.DATABASE_URL!=='pglite:memory'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(address)||!['127.0.0.1','localhost'].includes(host))return res.status(403).send('Isolated preview is available on loopback only.');
 res.set('Cache-Control','no-store');next();
}
async function main(){
 const counts=await fixtures();
 const express=require('express'),previewApp=express();previewApp.disable('x-powered-by');previewApp.use(loopback);
 if(process.env.EVOLIX_PUSH_TEST_TRANSPORT==='true'){
  const events=[];require('../src/services/push-transport').send=async(_subscription,payload)=>{events.push(JSON.parse(payload));return {statusCode:201};};
  previewApp.get('/__preview/push-events',(_req,res)=>res.json({synthetic:true,realPushTransport:false,events}));
 }
 previewApp.get('/__preview/admin',(req,res)=>{
  const user=users.get(req.query.role||'owner');if(!user)return res.status(400).send('Choose super, owner, catalogue or orders.');
  const signed=require('../src/services/storefront-session').signIn(res,user);
  require('../src/routes/auth').clearCustomer(res);
  const query=['CATALOG_MANAGER','ORDER_MANAGER'].includes(user.role)?'?view=workspace':'';
  return res.redirect(303,frontend.origin+signed.account.dashboard+query);
 });
 previewApp.get('/__preview/status',(_req,res)=>res.json({...preview,counts,frontend:frontend.origin}));
 previewApp.use((req,res,next)=>{
  if(req.path==='/api/storefront/admin/bootstrap'){
   const original=res.json.bind(res);res.json=body=>original(body&&typeof body==='object'&&!body.error?{...body,preview}:body);
  }
  next();
 });
 previewApp.use(require('../src/app'));
 const server=previewApp.listen(port,'127.0.0.1',()=>console.log(JSON.stringify({ready:true,url:origin+'/__preview/admin?role=owner',roles:['super','owner','catalogue','orders','content'],frontend:frontend.origin,...preview,counts},null,2)));
 server.on('error',error=>{console.error('Isolated preview failed: '+error.message);db.pool.end().finally(()=>process.exit(1));});
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{await db.pool.end();process.exit(0);}));
}
main().catch(async error=>{console.error('Isolated preview setup failed: '+error.message);await db.pool.end();process.exit(1);});
