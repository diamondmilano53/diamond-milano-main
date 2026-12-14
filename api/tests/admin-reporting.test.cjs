process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {db,app,request,setup}=require('./fixture.cjs');
const reports=require('../src/services/admin-reporting'),{reportingRange}=require('../src/services/reporting-dates');
const range={range:'custom',start:'2020-01-02',end:'2020-01-02'},clock=new Date('2020-01-03T10:00:00.000Z');
let token,adminId,productId,variantId,ownerToken,catalogueToken,orderToken;
const get=(path,auth=token)=>request(app).get('/api/storefront/admin/control'+path).set('Authorization','Bearer '+auth);
before(async()=>{token=await setup();adminId=(await db.query('SELECT id FROM admin_users ORDER BY id LIMIT 1')).rows[0].id;
 for(const [role,name] of [['ADMIN','Owner'],['CATALOG_MANAGER','Catalogue'],['ORDER_MANAGER','Orders']]){
  const user=(await db.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',[name,name.toLowerCase()+'@example.invalid','isolated-fixture-hash',role])).rows[0],value=require('../src/middleware/auth').issue(user,'admin');
  if(role==='ADMIN')ownerToken=value;else if(role==='CATALOG_MANAGER')catalogueToken=value;else orderToken=value;
 }
});
after(()=>db.pool.end());
const sum=values=>values.reduce((total,value)=>total+BigInt(value),0n).toString();
async function order(label,created,subtotal,{status='confirmed',quoted=null,pending=false,currency='KWD',redacted=false}={}){
 return (await db.query(`INSERT INTO orders(order_number,customer_name,customer_phone,customer_email,customer_address,currency,status,payment_method,total_amount,subtotal,delivery_fee,idempotency_key,checkout_fingerprint,tracking_token_hash,whatsapp_details,whatsapp_status,pricing_pending,quoted_total,created_at,updated_at,customer_details_deleted_at)
 VALUES($1,'PRIVATE BUYER','+96599999999','private@example.invalid','PRIVATE ADDRESS',$2,$3,'WHATSAPP',$4,$4,0,$5,'fixture','fixture','{}',$6,$7,$8,$9,$9,$10) RETURNING *`,['REPORT-'+label,currency,status==='cancelled'?'CANCELLED':'CONFIRMED',subtotal,crypto.randomUUID(),status,pending,quoted,created,redacted?created:null])).rows[0];
}
async function history(row,status,time){await db.query('INSERT INTO order_status_history(order_id,new_status,changed_by_admin_id,created_at) VALUES($1,$2,$3,$4)',[row.id,status,adminId,time]);}
async function collection(row,amount,time,linked=true){
 await db.query("INSERT INTO payments(order_id,provider,provider_invoice_id,status,amount,currency,raw_reference,created_at,updated_at) VALUES($1,'whatsapp',$2,'SUCCESS',$3,$4,'Payment manually confirmed by store owner',$5,$5)",[row.id,'manual-'+row.id,amount,row.currency,time]);
 await history(row,'PAID',time);
 if(linked)await db.query("INSERT INTO admin_audit_log(admin_id,action,entity_id,details,created_at) VALUES($1,'whatsapp.request.update',$2,$3,$4)",[adminId,String(row.id),JSON.stringify({status:'paid'}),time]);
}
async function line(row,quantity,price,onRequest=false){await db.query('INSERT INTO order_items(order_id,product_id,variant_id,quantity,price_at_purchase,product_name_en,sku_at_purchase,price_on_request) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[row.id,productId,variantId,quantity,price,'=HYPERLINK("private")','DM-999-01',onRequest]);}

test('Kuwait ranges honor local midnight, exclusive end, equal comparison and invalid dates',()=>{
 const custom=reportingRange(range,clock);assert.equal(custom.range.timezone,'Asia/Kuwait');assert.equal(custom.range.start,'2020-01-01T21:00:00.000Z');assert.equal(custom.range.end,'2020-01-02T21:00:00.000Z');assert.equal(custom.priorRange.start,'2019-12-31T21:00:00.000Z');assert.equal(custom.priorRange.end,'2020-01-01T21:00:00.000Z');
 const today=reportingRange({range:'today'},new Date('2020-01-02T22:30:00.000Z'));assert.equal(today.range.start,'2020-01-02T21:00:00.000Z');assert.equal(today.range.end,'2020-01-02T22:30:00.000Z');assert.equal(today.range.partial,true);assert.equal(today.priorRange.end,'2020-01-01T22:30:00.000Z');
 for(const preset of ['yesterday','last7','last30','last90','month','year']){const value=reportingRange({range:preset},clock);assert.equal(+new Date(value.range.end)-+new Date(value.range.start),+new Date(value.priorRange.end)-+new Date(value.priorRange.start));}
 for(const invalid of [{range:'all'},{range:'custom',start:'2020-02-30',end:'2020-03-01'},{range:'custom',start:'2018-01-01',end:'2020-01-01'},{range:'custom',start:'2020-01-04',end:'2020-01-04'}])assert.throws(()=>reportingRange(invalid,clock));
});

test('empty financial data is a real zero while absent tracking and historical confirmation amounts are unavailable',async()=>{
 const result=await reports.reporting(range,db,clock);assert.equal(result.current.placed.count,0);assert.equal(result.current.placed.value.amount,'0.000');assert.equal(result.current.collections.value.amount,'0.000');assert.equal(result.traffic.views,null);assert.equal(result.traffic.priorViews,null);assert.equal(result.traffic.status,'unavailable');assert.equal(result.coverage.traffic.status,'unavailable');assert.equal(result.current.confirmations.value,null);assert.equal(result.coverage.funnel.status,'unavailable');
});

test('fixtures reconcile exact fils, redacted finances, cancellation events, legacy labels and auditable manual collections',async()=>{
 const category=(await db.query("INSERT INTO categories(name_en,slug) VALUES('Fixture','report-fixture') RETURNING id")).rows[0].id;
 productId=(await db.query("INSERT INTO products(source_url,source_identity_hash,sku,slug,name_en,category_id,selling_price,currency,status,variants_enabled) VALUES('fixture-report','fixture-report','DM-999','fixture-report','Fixture',$1,'0.001','KWD','ACTIVE',true) RETURNING id",[category])).rows[0].id;
 variantId=(await db.query("INSERT INTO product_variants(product_id,name_en,name_ar,sku,status,inventory_quantity,selling_price,image_url) VALUES($1,'Fixture','تجريبي','DM-999-01','ACTIVE',100,'0.001','https://media.example.invalid/fixture.webp') RETURNING id",[productId])).rows[0].id;
 await order('BEFORE','2020-01-01T20:59:59.999Z','99.000');
 const first=await order('START','2020-01-01T21:00:00.000Z','0.001',{status:'paid',quoted:'0.001'});await history(first,'CONFIRMED','2020-01-01T21:10:00Z');await history(first,'CONFIRMED','2020-01-01T21:20:00Z');await collection(first,'0.001','2020-01-01T22:00:00Z');await line(first,1,'0.001');
 const redacted=await order('REDACTED','2020-01-02T05:00:00Z','0.999',{status:'paid',quoted:'0.999',redacted:true});await history(redacted,'CONFIRMED','2020-01-02T05:01:00Z');await collection(redacted,'0.999','2020-01-02T06:00:00Z');await line(redacted,3,'0.333');
 const cancelled=await order('CANCELLED','2020-01-02T20:59:59.999Z','2.500',{status:'cancelled'});await history(cancelled,'CANCELLED','2020-01-02T20:59:59.999Z');await line(cancelled,1,'2.500');
 await order('END','2020-01-02T21:00:00.000Z','500.000');
 const unknown=await order('UNKNOWN','2020-01-02T10:00:00Z','0.000',{pending:true});await history(unknown,'CONFIRMED','2020-01-02T10:01:00Z');await line(unknown,2,'0.000',true);
 await order('LEGACY-PAID','2020-01-02T08:00:00Z','5.000',{status:'paid',quoted:'5.000'});
 const unlinked=await order('UNLINKED','2020-01-02T09:00:00Z','7.000',{status:'paid',quoted:'7.000'});await collection(unlinked,'7.000','2020-01-02T09:01:00Z',false);
 const foreign=await order('FOREIGN','2020-01-02T09:30:00Z','900.000',{currency:'USD',quoted:'900.000'});await history(foreign,'CONFIRMED','2020-01-02T09:31:00Z');
 await db.query("INSERT INTO return_requests(order_id,reason,reason_code,items,status,created_at) VALUES($1,'PRIVATE RETURN REASON','OTHER',$2,'REQUESTED','2020-01-02T13:00:00Z')",[first.id,JSON.stringify([{product_id:productId,quantity:1}])]);
 const result=await reports.reporting(range,db,clock);
 assert.equal(result.current.placed.count,7);assert.equal(result.current.placed.pricedCount,5);assert.equal(result.current.placed.value.amount,'15.500');assert.equal(result.current.placed.value.fils,'15500');
 assert.equal(result.current.currentAgreements.count,6);assert.equal(result.current.currentAgreements.pricedCount,4);assert.equal(result.current.currentAgreements.value.amount,'13.000');assert.equal(result.current.confirmations.count,4);assert.equal(result.current.confirmations.value,null);
 assert.equal(result.current.collections.count,2);assert.equal(result.current.collections.value.amount,'1.000');assert.equal(result.current.collections.value.fils,'1000');assert.equal(result.coverage.collections.excludedLegacyLabels,2);assert.equal(result.coverage.collections.unlinkedLedgerEntries,1);assert.equal(result.coverage.collections.status,'partial');
 assert.equal(result.current.cancellations.count,1);assert.equal(result.current.returns.cases,1);assert.equal(result.current.returns.items,1);assert.equal(result.current.returns.affectedOrders,1);assert.equal(result.coverage.currencies.excludedOrders,1);
 assert.equal(result.drilldowns.placed.rows.find(row=>row.id===redacted.order_number).redacted,true);assert.ok(!result.drilldowns.placed.rows.some(row=>row.id==='REPORT-BEFORE'||row.id==='REPORT-END'));
 assert.equal(result.products[0].confirmedUnits,6);assert.equal(result.products[0].confirmedKnownLineValue.fils,'1000');
 assert.equal(sum(result.series.map(row=>row.collectionsValue.fils)),result.current.collections.value.fils);assert.equal(sum(result.series.map(row=>row.placedValue?.fils||'0')),result.current.placed.value.fils);
 const text=JSON.stringify(result);for(const privateText of ['PRIVATE BUYER','private@example.invalid','PRIVATE ADDRESS','PRIVATE RETURN REASON','+96599999999'])assert.ok(!text.includes(privateText));
});

test('visitor reports use retained real sessions and paths, with optional capture and no invented funnel',async()=>{
 await require('../src/services/commerce-settings').setSettings('storefront_analytics',{enabled:true});
 const first=crypto.randomUUID(),second=crypto.randomUUID();
 for(const [session,path,time] of [[first,'/collection','2020-01-01T20:59:59.999Z'],[first,'/watches/fixture-report','2020-01-01T21:00:00Z'],[first,'/cart','2020-01-02T05:00:00Z'],[second,'/checkout','2020-01-02T06:00:00Z'],[second,'/cart','2020-01-02T21:00:00Z']])await db.query('INSERT INTO storefront_visits(session_id,path,created_at) VALUES($1,$2,$3)',[session,path,time]);
 const result=await reports.reporting(range,db,clock);assert.equal(result.traffic.views,3);assert.equal(result.traffic.anonymousSessions,2);assert.equal(result.traffic.priorViews,1);assert.equal(result.traffic.pages.reduce((sum,row)=>sum+row.views,0),3);assert.equal(result.traffic.status,'partial');assert.equal(result.coverage.funnel.status,'unavailable');assert.equal(result.coverage.sources.status,'unavailable');assert.ok(!JSON.stringify(result).includes(first));
});

test('an unrelated actor or timestamp cannot certify a ledger row and foreign collections never enter KWD totals',async()=>{
 const unlinked=(await db.query("SELECT * FROM orders WHERE order_number='REPORT-UNLINKED'")).rows[0],owner=(await db.query("SELECT id FROM admin_users WHERE role='ADMIN'")).rows[0];
 for(const [actor,time] of [[owner.id,'2020-01-02T09:01:00Z'],[adminId,'2020-01-02T09:02:00Z']])await db.query("INSERT INTO admin_audit_log(admin_id,action,entity_id,details,created_at) VALUES($1,'whatsapp.request.update',$2,$3,$4)",[actor,String(unlinked.id),JSON.stringify({status:'paid'}),time]);
 const foreign=(await db.query("SELECT * FROM orders WHERE order_number='REPORT-FOREIGN'")).rows[0];await collection(foreign,'900.000','2020-01-02T09:35:00Z');
 const result=await reports.reporting(range,db,clock);assert.equal(result.current.collections.value.fils,'1000');assert.equal(result.current.collections.count,2);assert.equal(result.coverage.collections.unlinkedLedgerEntries,1);assert.equal(result.coverage.currencies.excludedPayments,1);
});

test('owner JSON and audited CSV agree, escape spreadsheet formulas, and contain no personal data',async()=>{
 const params='?range=custom&start=2020-01-02&end=2020-01-02',response=await get('/reporting'+params,ownerToken);assert.equal(response.status,200,JSON.stringify(response.body));assert.equal(response.body.current.collections.value.amount,'1.000');assert.match(response.headers['cache-control'],/no-store/);
 const exported=await get('/reporting.csv'+params,ownerToken);assert.equal(exported.status,200,exported.text);assert.match(exported.headers['content-type'],/text\/csv/);assert.ok(exported.text.includes('"1.000"'));assert.ok(exported.text.includes('"15.500"'));
 const products=await get('/reporting.csv'+params+'&report=products',ownerToken);assert.equal(products.status,200);assert.ok(products.text.includes("'=HYPERLINK"));
 assert.equal((await db.query("SELECT COUNT(*)::int count FROM admin_audit_log WHERE action='report.export'")).rows[0].count,2);
 for(const body of [exported.text,products.text])for(const sensitive of ['PRIVATE BUYER','private@example.invalid','PRIVATE ADDRESS','+96599999999'])assert.ok(!body.includes(sensitive));
 assert.equal((await get('/reporting.csv'+params+'&report=customers',ownerToken)).status,400);
});

test('staff financial API calls and CSV are denied, while workspace summaries retain only their actual capabilities',async()=>{
 for(const staff of [catalogueToken,orderToken]){
  assert.equal((await get('/reporting?range=today',staff)).status,403);assert.equal((await get('/reporting.csv?range=today',staff)).status,403);
  const result=await get('/workspace-summary',staff);assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.capabilities.financialReports,false);assert.ok(!JSON.stringify(result.body).includes('15.500'));assert.equal(result.body.current,undefined);assert.equal(result.body.system,undefined);
 }
 const catalogue=(await get('/workspace-summary',catalogueToken)).body;assert.ok(catalogue.inventory);assert.equal(catalogue.queues,undefined);
 const orders=(await get('/workspace-summary',orderToken)).body;assert.ok(orders.queues);assert.equal(orders.inventory,undefined);
 assert.equal((await request(app).get('/api/storefront/admin/control/reporting')).status,401);
});

test('per-order history preserves actor and collection proof for order staff without exposing free notes or claiming legacy payment proof',async()=>{
 const proof=await get('/order-history/REPORT-REDACTED',orderToken);assert.equal(proof.status,200,JSON.stringify(proof.body));assert.equal(proof.body.collectionEvidence.state,'operator-attested');assert.equal(proof.body.collectionEvidence.money.amount,'0.999');assert.equal(proof.body.collectionEvidence.actor,'TEST admin');assert.equal(proof.body.events.length,2);
 assert.ok(proof.body.events.every(row=>row.actor&&row.actor.id===adminId));assert.equal(proof.body.coverage.status,'partial');
 const legacy=await get('/order-history/REPORT-LEGACY-PAID',orderToken);assert.equal(legacy.status,200);assert.equal(legacy.body.collectionEvidence.state,'legacy-paid-unverified');assert.equal(legacy.body.collectionEvidence.money,null);assert.equal(legacy.body.coverage.status,'unavailable');
 const unlinked=await get('/order-history/REPORT-UNLINKED',ownerToken);assert.equal(unlinked.body.collectionEvidence.state,'legacy-paid-unverified');
 assert.equal((await get('/order-history/REPORT-REDACTED',catalogueToken)).status,403);assert.equal((await get('/order-history/DOES-NOT-EXIST',orderToken)).status,404);
 const json=JSON.stringify(proof.body);for(const privateText of ['PRIVATE BUYER','private@example.invalid','PRIVATE ADDRESS','PRIVATE RETURN REASON'])assert.ok(!json.includes(privateText));
});
