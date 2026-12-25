const crypto=require('node:crypto'),db=require('../db'),catalogue=require('./storefront-catalogue'),{fail}=require('../utils/http'),money=require('../utils/money');
const paymentPreferences=require('./checkout-payment-preference');
const limits={fullName:100,phone:32,email:120,country:60,city:80,area:80,block:40,street:120,building:60,floor:30,unit:30,postal:20,notes:300};const required=new Set(['fullName','phone','country','city','area','block','street','building']);
function details(body){if(!body||typeof body!=='object'||Array.isArray(body)||body.consent!==true)fail('Agree to save and share your order request.');const result=Object.fromEntries(Object.entries(limits).map(([key,max])=>[key,catalogue.text(body[key]||'',max,required.has(key))]));const phone=result.phone.replace(/[٠-٩]/g,n=>n.charCodeAt(0)-1632).replace(/[۰-۹]/g,n=>n.charCodeAt(0)-1776);if(result.fullName.length<2||!/^\+?[\d ().-]+$/.test(phone)||phone.replace(/\D/g,'').length<8||phone.replace(/\D/g,'').length>15)fail('Check your name and phone number.');if(result.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email))fail('Check your email.');return result}
function orderRevision(order){return crypto.createHash('sha256').update(JSON.stringify([order.id,order.whatsapp_status,order.owner_note||'',order.quoted_total??null,new Date(order.updated_at).toISOString()])).digest('hex')}
async function view(order,connection=db,items=null){const rows=items||(await connection.query('SELECT i.*,s.store_key FROM order_items i LEFT JOIN storefront_products s ON s.product_id=i.product_id WHERE order_id=$1 ORDER BY i.id',[order.id])).rows;return {id:order.order_number,nativeId:order.id,revision:orderRevision(order),collectionState:order.collection_attested?'operator-attested':['paid','fulfilled'].includes(order.whatsapp_status)?'legacy-paid-unverified':'pending',deliveryState:order.delivery_attested?'delivered':order.whatsapp_status==='fulfilled'?'legacy-fulfilled':'unfulfilled',created:new Date(order.created_at).getTime()/1000,status:order.whatsapp_status,...(paymentPreferences.label(order.whatsapp_details?.paymentPreference)?{paymentPreference:order.whatsapp_details.paymentPreference,paymentPreferenceLabel:paymentPreferences.label(order.whatsapp_details.paymentPreference)}:{}),details:order.whatsapp_details,items:rows.map(i=>({productId:i.store_key||'product-'+i.product_id,name:i.product_name_en,sku:i.sku_at_purchase,finish:[i.variant_name_en||'',i.variant_name_ar||''],quantity:i.quantity,price:i.price_on_request?null:i.price_at_purchase,image:i.image_at_purchase||'',productPath:i.product_path_at_purchase||''})),total:order.pricing_pending?null:order.subtotal,quotedTotal:order.quoted_total,currency:order.currency}}
async function create(body,customerId=null,checkoutKey=null){const requestedPayment=paymentPreferences.validate(body.paymentPreference);const customer=details(body.details),key=body.requestKey;if(typeof key!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(key))fail('A valid request key is required.');if(!Array.isArray(body.items)||body.items.length<1||body.items.length>50)fail('Select one to 50 watches.');const client=await db.pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['whatsapp:'+key]);if(body.saveDetails===true)customerId=await require('./checkout-profile').save(client,{...customer,notes:body.profileNotes===undefined?customer.notes:catalogue.text(body.profileNotes,300)},customerId,checkoutKey);const source=await catalogue.load(true,client),seen=new Set();const selected=body.items.map(line=>{if(!line||typeof line!=='object'||typeof line.productId!=='string'||!Number.isInteger(line.variant)||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>99)fail('Check the watch and quantity.');const p=source.products.find(p=>p.id===line.productId),v=p?.variants[line.variant],identity=line.productId+':'+line.variant;if(seen.has(identity))fail('Combine quantities for the same colour.');seen.add(identity);if(!p?.published||p.stockStatus==="OUT_OF_STOCK"||!v?.active||v.stock!=null&&v.stock<line.quantity)fail('A selected watch or quantity is unavailable. Refresh your bag.',409);return {p,v,index:line.variant,quantity:line.quantity}});
await client.query('SELECT id FROM products WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE',[selected.map(l=>l.p.nativeId)]);await client.query('SELECT id FROM product_variants WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE',[selected.map(l=>l.v.nativeId)]);
// Re-read after locks so concurrent stock or price edits cannot produce stale snapshots.
const locked=await catalogue.load(true,client);for(const line of selected){const p=locked.products.find(p=>p.id===line.p.id),v=p?.variants[line.index];if(!p?.published||p.stockStatus==="OUT_OF_STOCK"||!v?.active||v.stock!=null&&v.stock<line.quantity)fail('The selected finish is unavailable.',409);line.p=p;line.v=v}
const normalized=selected.map(l=>({productId:l.p.nativeId,variantId:l.v.nativeId,quantity:l.quantity})),fingerprint=crypto.createHash('sha256').update(JSON.stringify({customer,customerId,items:normalized})).digest('hex');let order=(await client.query('SELECT * FROM orders WHERE idempotency_key=$1 FOR UPDATE',['whatsapp:'+key])).rows[0];if(order&&(order.customer_id||null)!==customerId)fail('This request belongs to another session.',409);const storedPayment=order?.whatsapp_details?.paymentPreference;if(order&&requestedPayment!==undefined&&requestedPayment!==storedPayment)fail(paymentPreferences.savedPreferenceMessage[0],409);const selectedPayment=order?storedPayment:(requestedPayment??paymentPreferences.defaultPreference);if(selectedPayment!==undefined)customer.paymentPreference=selectedPayment;if(order&&order.customer_details_deleted_at)fail('This request was removed. Start a new request.',409);if(order&&order.checkout_fingerprint===fingerprint){await client.query('COMMIT');return view(order)}if(order&&order.whatsapp_status!=='awaiting-whatsapp')fail('This request is being processed. Please contact the store.',409);
const isNew=!order;const pending=selected.some(l=>l.v.price==null),subtotal=selected.reduce((n,l)=>n+(l.v.price==null?0:money.minor(l.v.price))*l.quantity,0)/money.scale();if(!order){const counter=(await client.query('UPDATE order_reference_counter SET value=value+1 WHERE id=1 RETURNING value')).rows[0].value;const number=(process.env.ORDER_PREFIX||'DM-')+String(counter).padStart(6,'0');order=(await client.query("INSERT INTO orders(order_number,customer_name,customer_phone,customer_email,customer_address,currency,status,payment_method,total_amount,subtotal,delivery_fee,idempotency_key,checkout_fingerprint,tracking_token_hash,whatsapp_details,whatsapp_status,pricing_pending) VALUES($1,$2,$3,$4,$5,$6,'PENDING_PAYMENT','WHATSAPP',$7,$7,0,$8,$9,$10,$11,'awaiting-whatsapp',$12) RETURNING *",[number,customer.fullName,customer.phone,customer.email||null,JSON.stringify(customer),money.currency(),subtotal.toFixed(money.decimals()),'whatsapp:'+key,fingerprint,crypto.randomBytes(32).toString('hex'),JSON.stringify(customer),pending])).rows[0];await client.query("INSERT INTO order_status_history(order_id,new_status,reason) VALUES($1,'PENDING_PAYMENT','WhatsApp request saved; message sending and payment unverified')",[order.id])}else{order=(await client.query('UPDATE orders SET customer_name=$2,customer_phone=$3,customer_email=$4,customer_address=$5,whatsapp_details=$9,subtotal=$6,total_amount=$6,pricing_pending=$7,checkout_fingerprint=$8,updated_at=NOW() WHERE id=$1 RETURNING *',[order.id,customer.fullName,customer.phone,customer.email||null,JSON.stringify(customer),subtotal.toFixed(money.decimals()),pending,fingerprint,JSON.stringify(customer)])).rows[0];await client.query('DELETE FROM order_items WHERE order_id=$1',[order.id])}
await client.query("UPDATE orders SET customer_id=$2,store_at_purchase=CASE WHEN store_at_purchase='{}'::jsonb THEN $3::jsonb ELSE store_at_purchase END WHERE id=$1",[order.id,customerId,JSON.stringify(require('../../../web/src/data/store-identity.json'))]);
for(const {p,v,quantity} of selected)await client.query('INSERT INTO order_items(order_id,product_id,variant_id,quantity,price_at_purchase,product_name_en,variant_name_en,variant_name_ar,sku_at_purchase,price_on_request,image_at_purchase,product_path_at_purchase) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[order.id,p.nativeId,v.nativeId,quantity,v.price||'0.000',[require('./watch-identity').brandNames[v.brand],require('./watch-identity').publicName(p.sku,p.name,v)].filter(Boolean).join(' · '),v.dial[0],v.dial[1],v.sku,v.price==null,(locked.images[v.images[0]]?.url||locked.images[v.images[0]]||''),'/watches/'+p.slug+'?sku='+encodeURIComponent(v.sku)]);if(isNew)await require('./order-push').enqueue(order,client);await client.query('COMMIT');return view(order);
}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}}
async function list(){
 const orders=(await db.query("SELECT id,order_number,whatsapp_status,owner_note,quoted_total,updated_at,created_at,whatsapp_details,pricing_pending,subtotal,currency FROM orders WHERE payment_method='WHATSAPP' AND customer_details_deleted_at IS NULL ORDER BY id DESC LIMIT 500")).rows;
 const ids=orders.map(order=>order.id);
 if(!ids.length)return [];
 const collection=new Set((await db.query("SELECT DISTINCT p.order_id FROM payments p WHERE p.order_id=ANY($1::int[]) AND p.provider='whatsapp' AND p.status='SUCCESS' AND p.currency='KWD' AND ("+require('./admin-reporting').evidenceSql+")",[ids])).rows.map(row=>row.order_id));
 const delivery=new Set((await db.query("SELECT DISTINCT entity_id FROM admin_audit_log WHERE action='whatsapp.request.update' AND entity_id=ANY($1::text[]) AND details->>'deliveryConfirmed'='true'",[ids.map(String)])).rows.map(row=>row.entity_id));
 const items=(await db.query('SELECT i.order_id,i.product_id,i.product_name_en,i.sku_at_purchase,i.variant_name_en,i.variant_name_ar,i.quantity,i.price_on_request,i.price_at_purchase,i.image_at_purchase,i.product_path_at_purchase,s.store_key FROM order_items i LEFT JOIN storefront_products s ON s.product_id=i.product_id WHERE i.order_id=ANY($1::int[]) ORDER BY i.order_id,i.id',[ids])).rows;
 const grouped=new Map();for(const item of items){if(!grouped.has(item.order_id))grouped.set(item.order_id,[]);grouped.get(item.order_id).push(item);}
 return Promise.all(orders.map(async order=>({...await view({...order,collection_attested:collection.has(order.id),delivery_attested:delivery.has(String(order.id))},db,grouped.get(order.id)||[]),note:order.owner_note})));
}
async function notifications(since){
 const after=since===undefined?null:Number(since);
 if(after!==null&&(!Number.isFinite(after)||after<0||after>Date.now()/1000+300))fail('Invalid order alert cursor.');
 const result=(await db.query(`SELECT
  (SELECT COUNT(*)::int FROM orders WHERE payment_method='WHATSAPP' AND customer_details_deleted_at IS NULL AND whatsapp_status IN ('awaiting-whatsapp','awaiting-payment')) pending,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id',order_number,'created',EXTRACT(EPOCH FROM created_at)::double precision) ORDER BY created_at DESC,id DESC)
   FROM (SELECT id,order_number,created_at FROM orders WHERE payment_method='WHATSAPP' AND customer_details_deleted_at IS NULL AND ($1::double precision IS NULL OR created_at>=to_timestamp($1::double precision)) ORDER BY created_at DESC,id DESC LIMIT $2) recent),'[]'::jsonb) orders`,[after,500])).rows[0];
 return result;
}

async function lockedOrderStock(client,orderId){
 const items=(await client.query('SELECT * FROM order_items WHERE order_id=$1 ORDER BY product_id,variant_id,id',[orderId])).rows;
 const productIds=[...new Set(items.map(item=>item.product_id))],variantIds=[...new Set(items.map(item=>item.variant_id).filter(id=>id!=null))];
 // Match checkout/catalogue locking: all parents first, then variants, in ID order.
 const products=(await client.query('SELECT id,status,stock_status,inventory_quantity FROM products WHERE id=ANY($1::int[]) AND deleted_at IS NULL ORDER BY id FOR UPDATE',[productIds])).rows;
 const variants=(await client.query('SELECT id,product_id,status,stock_status,inventory_quantity FROM product_variants WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE',[variantIds])).rows;
 const stock=new Map();
 for(const item of items){
  const parent=products.find(product=>product.id===item.product_id),row=item.variant_id?variants.find(variant=>variant.id===item.variant_id&&variant.product_id===item.product_id):parent;
  if(!parent||parent.status!=='ACTIVE'||parent.stock_status==='OUT_OF_STOCK'||!row||row.status!=='ACTIVE'||row.stock_status==='OUT_OF_STOCK')fail('Stock needs review before confirming this order.',409);
  const key=(item.variant_id?'variant:':'product:')+row.id;
  if(!stock.has(key))stock.set(key,{id:row.id,table:item.variant_id?'product_variants':'products',available:row.inventory_quantity,quantity:0,items:[]});
  const selected=stock.get(key);selected.quantity+=item.quantity;selected.items.push(item);
 }
 for(const selected of stock.values())if(selected.available!=null&&selected.available<selected.quantity)fail('Stock needs review before confirming this order.',409);
 return stock;
}
async function deductDeliveredStock(client,orderId){
 const stock=await lockedOrderStock(client,orderId);
 for(const selected of stock.values()){
  if(selected.available==null)continue;
  await client.query(`UPDATE ${selected.table} SET inventory_quantity=inventory_quantity-$2,stock_status=CASE WHEN inventory_quantity-$2=0 THEN 'OUT_OF_STOCK' ELSE stock_status END WHERE id=$1`,[selected.id,selected.quantity]);
  for(const item of selected.items)await client.query('UPDATE order_items SET inventory_reserved_quantity=$2 WHERE id=$1',[item.id,item.quantity]);
 }
}
async function update(number,body,adminId){
 const allowed=['awaiting-whatsapp','confirmed','awaiting-payment','paid','fulfilled','cancelled'];
 if(!allowed.includes(body.status))fail('Choose a valid request status.');
 const note=catalogue.text(body.note||'',1000),quoted=catalogue.price(body.quotedTotal),client=await db.pool.connect();
 try{
  await client.query('BEGIN');
  const order=(await client.query("SELECT * FROM orders WHERE order_number=$1 AND payment_method='WHATSAPP' FOR UPDATE",[number])).rows[0];
  if(!order)fail('Request not found.',404);
  if(body.expectedRevision!==undefined&&body.expectedRevision!==orderRevision(order))fail('This order changed. Reload its current details before saving.',409);
  if(['fulfilled','cancelled'].includes(order.whatsapp_status)&&body.status!==order.whatsapp_status)fail('Completed or cancelled requests cannot be reopened.',409);
  if(body.status==='fulfilled'&&!['paid','fulfilled'].includes(order.whatsapp_status))fail('Record the confirmed payment before fulfilment.',409);
  if(['paid','fulfilled'].includes(order.whatsapp_status)&&!['paid','fulfilled'].includes(body.status))fail('Contact the customer to arrange any refund; a recorded payment cannot be erased.',409);
  if(['paid','fulfilled'].includes(order.whatsapp_status)&&quoted!=null&&quoted!==order.quoted_total)fail('The recorded payment amount stays fixed. Arrange a refund separately if required.',409);
  if(body.status==='paid'&&order.whatsapp_status!=='paid'){
   const amount=quoted??order.quoted_total??(order.pricing_pending?null:order.subtotal);
   if(amount==null)fail('Enter the final amount agreed with the customer before recording payment.');
   await lockedOrderStock(client,order.id);
   await client.query("INSERT INTO payments(order_id,provider,provider_invoice_id,status,amount,currency,raw_reference) VALUES($1,'whatsapp',$2,'SUCCESS',$3,$4,'Payment manually confirmed by store owner')",[order.id,'manual-'+order.id,amount,order.currency]);
   // Payment is recorded now; quantity is deducted only on confirmed delivery.
   await client.query("UPDATE orders SET status='CONFIRMED',total_amount=$2,quoted_total=$2 WHERE id=$1",[order.id,amount]);
  }
  if(body.status==='fulfilled'){
   // Earlier releases already deducted paid orders. Preserve those allocations.
   if(order.whatsapp_status!=='fulfilled'&&!order.inventory_reserved)await deductDeliveredStock(client,order.id);
   await client.query("UPDATE orders SET status='DELIVERED',inventory_reserved=true WHERE id=$1",[order.id]);
  }
  if(body.status==='cancelled')await client.query("UPDATE orders SET status='CANCELLED' WHERE id=$1",[order.id]);
  await client.query('UPDATE orders SET whatsapp_status=$2,owner_note=$3,quoted_total=COALESCE($4,quoted_total),updated_at=NOW() WHERE id=$1',[order.id,body.status,note,quoted]);
  await client.query('INSERT INTO order_status_history(order_id,new_status,reason,changed_by_admin_id) VALUES($1,$2,$3,$4)',[order.id,body.status.toUpperCase(),'Owner updated WhatsApp request',adminId]);
  await require('./commerce-settings').audit(adminId,'whatsapp.request.update',order.id,{status:body.status,...(body.status==='fulfilled'&&body.deliveryConfirmed===true?{deliveryConfirmed:true}:{}),...(body.status==='paid'&&body.collectionVerified===true?{fundsManuallyVerified:true}:{})},client);
  await client.query('COMMIT');return {id:number,status:body.status};
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
async function redact(number,adminId){const r=await db.query("UPDATE orders SET customer_name='Deleted customer',customer_phone='',customer_email=NULL,customer_address='{}',whatsapp_details='{}',owner_note='',customer_details_deleted_at=NOW() WHERE order_number=$1 AND payment_method='WHATSAPP' RETURNING id",[number]);if(!r.rows.length)fail('Request not found.',404);await require('./commerce-settings').audit(adminId,'whatsapp.customer.redacted',r.rows[0].id);return {success:true}}
module.exports={create,list,notifications,update,redact,details};
