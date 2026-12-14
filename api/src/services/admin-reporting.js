const db=require('../db'),{fail}=require('../utils/http'),{reportingRange,localDate,shift,DAY}=require('./reporting-dates');
const settings=require('./commerce-settings');
function fils(value){
 const text=String(value);if(!/^\d+(?:\.\d{1,3})?$/.test(text))throw Error('A monetary source has invalid KWD precision.');
 const [whole,fraction='']=text.split('.');return BigInt(whole)*1000n+BigInt(fraction.padEnd(3,'0'));
}
function money(value){const amount=BigInt(value);return {amount:(amount/1000n).toString()+'.'+(amount%1000n).toString().padStart(3,'0'),fils:amount.toString(),currency:'KWD'};}
const inside=(date,range)=>date!=null&&+new Date(date)>=+new Date(range.start)&&+new Date(date)<+new Date(range.end);
const knownMoney=(value,known,total)=>known||!total?money(value):null;
function metrics(orders,payments,returns,range){
 const placed=orders.filter(row=>inside(row.created_at,range)),agreements=placed.filter(row=>row.status!=='CANCELLED'&&['confirmed','awaiting-payment','paid','fulfilled'].includes(row.whatsapp_status));
 const priced=placed.filter(row=>row.currency==='KWD'&&!row.pricing_pending),agreed=agreements.filter(row=>row.currency==='KWD'&&row.quoted_total!=null),confirmed=orders.filter(row=>inside(row.first_confirmed_at,range));
 const collected=payments.filter(row=>inside(row.created_at,range)&&row.verified&&row.currency==='KWD'),cancelled=orders.filter(row=>inside(row.cancelled_at,range)),cases=returns.filter(row=>inside(row.created_at,range));
 const placedFils=priced.reduce((sum,row)=>sum+fils(row.subtotal),0n),agreedFils=agreed.reduce((sum,row)=>sum+fils(row.quoted_total),0n),collectionFils=collected.reduce((sum,row)=>sum+fils(row.amount),0n);
 return {
  placed:{count:placed.length,pricedCount:priced.length,value:knownMoney(placedFils,priced.length,placed.length),scope:'Creation cohort; known placement snapshots; gross before cancellations'},
  currentAgreements:{count:agreements.length,pricedCount:agreed.length,value:knownMoney(agreedFils,agreed.length,agreements.length),aov:agreed.length?money((agreedFils+BigInt(Math.floor(agreed.length/2)))/BigInt(agreed.length)):null,scope:'Creation cohort; current non-cancelled agreed amounts, not historical confirmation value'},
  confirmations:{count:confirmed.length,value:null,aov:null,scope:'First explicitly recorded CONFIRMED transition; agreed amount at that time is not captured'},
  collections:{count:collected.length,value:money(collectionFils),scope:'Gross linked manual payment attestations by ledger timestamp; no reversals netted'},
  cancellations:{count:cancelled.length,scope:'Distinct orders by first recorded cancellation event'},
  returns:{cases:cases.length,affectedOrders:new Set(cases.map(row=>row.order_id)).size,items:cases.reduce((sum,row)=>sum+(row.items||[]).reduce((n,item)=>n+Number(item.quantity||0),0),0)},
 };
}
function seriesFor(orders,payments,returns,range){
 const days=[];for(let date=range.startDate;date<=range.endDate;date=shift(date,1)){
  const start=new Date(date+'T00:00:00.000Z').getTime()-3*3600000;
  const period={start:new Date(Math.max(start,+new Date(range.start))).toISOString(),end:new Date(Math.min(start+DAY,+new Date(range.end))).toISOString()};
  const value=metrics(orders,payments,returns,period);
  days.push({date,placedCount:value.placed.count,placedPricedCount:value.placed.pricedCount,placedValue:value.placed.value,recordedConfirmations:value.confirmations.count,confirmedValue:null,collectionsCount:value.collections.count,collectionsValue:value.collections.value,cancellations:value.cancellations.count,returnCases:value.returns.cases});
 }return days;
}
const evidenceSql=`EXISTS(SELECT 1 FROM order_status_history h JOIN admin_audit_log a
 ON a.admin_id=h.changed_by_admin_id AND a.action='whatsapp.request.update' AND a.entity_id=p.order_id::text
 AND a.details->>'status'='paid' AND a.created_at=p.created_at
 JOIN admin_users u ON u.id=h.changed_by_admin_id
 WHERE h.order_id=p.order_id AND h.new_status='PAID' AND h.created_at=p.created_at)
 AND p.provider_invoice_id='manual-'||p.order_id::text AND p.raw_reference='Payment manually confirmed by store owner'`;
async function stockSnapshot(client){
 const rows=(await client.query(`SELECT v.sku,v.inventory_quantity,v.stock_status,COALESCE(v.selling_price,p.selling_price) AS selling_price,
  COALESCE(v.price_on_request,p.price_on_request) AS price_on_request,v.name_en,v.name_ar,v.image_url,
  p.stock_status AS parent_stock,p.low_stock_threshold,p.status AS parent_status,c.status AS category_status,v.status
  FROM product_variants v JOIN products p ON p.id=v.product_id JOIN categories c ON c.id=p.category_id
  WHERE p.deleted_at IS NULL AND p.status<>'ARCHIVED' AND v.status<>'ARCHIVED'`)).rows;
 const listed=rows.filter(row=>row.parent_status==='ACTIVE'&&row.category_status==='ACTIVE'&&row.status==='ACTIVE'),buckets={unknown:0,zero:0,low:0,available:0};
 for(const row of listed){const n=row.inventory_quantity;buckets[n==null?'unknown':n===0?'zero':n<=row.low_stock_threshold?'low':'available']++;}
 return {eligible:rows.length,listed:listed.length,buckets,blocked:listed.filter(row=>row.parent_stock==='OUT_OF_STOCK'||row.stock_status==='OUT_OF_STOCK').length,missingPrice:listed.filter(row=>row.price_on_request||row.selling_price==null).length,
  completeness:{passing:listed.filter(row=>row.inventory_quantity!=null&&row.selling_price!=null&&!row.price_on_request&&row.image_url&&row.name_en&&row.name_ar).length,total:listed.length,rules:['Recorded quantity','Known priced finish','Assigned image','English and Arabic finish names']},
  definition:'Quantity buckets use recorded native SKU quantities. Global and finish availability blocks are reported separately; unknown is not zero.'};
}
async function reporting(query={},connection=db,now=new Date()){
 const {range,priorRange}=reportingRange(query,now),client=await connection.pool.connect();
 try{
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const window=[priorRange.start,range.end];
  const orders=(await client.query(`WITH events AS(SELECT order_id,
   MIN(created_at) FILTER(WHERE new_status='CONFIRMED' AND changed_by_admin_id IS NOT NULL) AS first_confirmed_at,
   MIN(created_at) FILTER(WHERE new_status='CANCELLED') AS cancelled_at FROM order_status_history GROUP BY order_id)
   SELECT o.id,o.order_number,o.created_at,o.status,o.whatsapp_status,o.currency,o.subtotal,o.quoted_total,o.pricing_pending,
    o.customer_details_deleted_at IS NOT NULL AS redacted,e.first_confirmed_at,e.cancelled_at,
    EXISTS(SELECT 1 FROM payments p WHERE p.order_id=o.id AND p.provider='whatsapp' AND p.status='SUCCESS' AND (${evidenceSql})) AS has_verified_collection
   FROM orders o LEFT JOIN events e ON e.order_id=o.id WHERE o.payment_method='WHATSAPP' AND
   ((o.created_at>=$1 AND o.created_at<$2) OR (e.first_confirmed_at>=$1 AND e.first_confirmed_at<$2)
    OR (e.cancelled_at>=$1 AND e.cancelled_at<$2) OR EXISTS(SELECT 1 FROM payments p WHERE p.order_id=o.id AND p.created_at>=$1 AND p.created_at<$2))
   ORDER BY o.id LIMIT 20001`,window)).rows;
  const payments=(await client.query(`SELECT p.id,p.order_id,p.amount,p.currency,p.created_at,p.provider_invoice_id,(${evidenceSql}) AS verified
   FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.payment_method='WHATSAPP' AND p.provider='whatsapp' AND p.status='SUCCESS' AND p.created_at>=$1 AND p.created_at<$2 ORDER BY p.id LIMIT 20001`,window)).rows;
  const returns=(await client.query(`SELECT r.id,r.order_id,o.order_number,r.status,r.items,r.created_at FROM return_requests r JOIN orders o ON o.id=r.order_id
   WHERE o.payment_method='WHATSAPP' AND r.created_at>=$1 AND r.created_at<$2 ORDER BY r.id LIMIT 20001`,window)).rows;
  if([orders,payments,returns].some(rows=>rows.length>20000))fail('This range exceeds the interactive report limit. Choose a shorter date range.',422);
  const lines=(await client.query('SELECT order_id,product_id,variant_id,sku_at_purchase,product_name_en,quantity,price_at_purchase,price_on_request FROM order_items WHERE order_id=ANY($1::int[]) ORDER BY id LIMIT 200001',[orders.map(row=>row.id)])).rows;
  if(lines.length>200000)fail('This range exceeds the interactive line-item limit. Choose a shorter date range.',422);
  const pipeline=(await client.query("SELECT COALESCE(whatsapp_status,'unknown') stage,COUNT(*)::int count FROM orders WHERE payment_method='WHATSAPP' GROUP BY whatsapp_status ORDER BY stage")).rows;
  const analytics=await settings.getSettings('storefront_analytics',client);
  const trafficTotals=(await client.query(`SELECT COUNT(*) FILTER(WHERE created_at>=$3)::int AS views,
   COUNT(DISTINCT session_id) FILTER(WHERE created_at>=$3)::int AS sessions,COUNT(*) FILTER(WHERE created_at<$4)::int AS prior_views,
   COUNT(DISTINCT session_id) FILTER(WHERE created_at<$4)::int AS prior_sessions FROM storefront_visits WHERE created_at>=$1 AND created_at<$2`,[priorRange.start,range.end,range.start,priorRange.end])).rows[0];
  const trafficDays=(await client.query(`SELECT (created_at AT TIME ZONE 'Asia/Kuwait')::date::text AS date,COUNT(*)::int views,COUNT(DISTINCT session_id)::int sessions
   FROM storefront_visits WHERE (created_at>=$1 AND created_at<$2) OR (created_at>=$3 AND created_at<$4) GROUP BY 1 ORDER BY 1`,[priorRange.start,priorRange.end,range.start,range.end])).rows;
  const pages=(await client.query('SELECT path,COUNT(*)::int views,COUNT(DISTINCT session_id)::int sessions FROM storefront_visits WHERE created_at>=$1 AND created_at<$2 GROUP BY path ORDER BY views DESC,path LIMIT 100',[range.start,range.end])).rows;
  const firstVisit=(await client.query('SELECT MIN(created_at) AS first_recorded_at,MAX(created_at) AS last_recorded_at FROM storefront_visits')).rows[0];
  const inventory=await stockSnapshot(client);
  await client.query('COMMIT');

  const current=metrics(orders,payments,returns,range),prior=metrics(orders,payments,returns,priorRange),products=new Map(),byOrder=new Map(orders.map(row=>[row.id,row]));
  for(const line of lines){const order=byOrder.get(line.order_id),placed=inside(order.created_at,range),confirmed=inside(order.first_confirmed_at,range);if(!placed&&!confirmed)continue;
   const key=line.variant_id?'variant:'+line.variant_id:'product:'+line.product_id;
   if(!products.has(key))products.set(key,{productId:line.product_id,variantId:line.variant_id,sku:line.sku_at_purchase||null,name:line.product_name_en,placedUnits:0,confirmedUnits:0,placedKnownValueFils:0n,confirmedKnownLineValueFils:0n,pricedPlacedUnits:0,pricedConfirmedUnits:0});
   const row=products.get(key),priced=order.currency==='KWD'&&!line.price_on_request,amount=priced?fils(line.price_at_purchase)*BigInt(line.quantity):0n;
   if(placed){row.placedUnits+=line.quantity;if(priced){row.placedKnownValueFils+=amount;row.pricedPlacedUnits+=line.quantity;}}
   if(confirmed){row.confirmedUnits+=line.quantity;if(priced){row.confirmedKnownLineValueFils+=amount;row.pricedConfirmedUnits+=line.quantity;}}
  }
  const productRows=[...products.values()].map(({placedKnownValueFils,confirmedKnownLineValueFils,...row})=>({...row,placedKnownValue:knownMoney(placedKnownValueFils,row.pricedPlacedUnits,row.placedUnits),confirmedKnownLineValue:knownMoney(confirmedKnownLineValueFils,row.pricedConfirmedUnits,row.confirmedUnits)})).sort((a,b)=>b.confirmedUnits-a.confirmedUnits||b.placedUnits-a.placedUnits||a.productId-b.productId);
  const paidLegacy=orders.filter(row=>['paid','fulfilled'].includes(row.whatsapp_status)&&!row.has_verified_collection);
  const orderRow=row=>({id:row.order_number,nativeId:row.id,createdAt:row.created_at,confirmedAt:row.first_confirmed_at,cancelledAt:row.cancelled_at,status:row.whatsapp_status,redacted:row.redacted,currency:row.currency,placedValue:row.currency==='KWD'&&!row.pricing_pending?money(fils(row.subtotal)):null,agreedValue:row.currency==='KWD'&&row.quoted_total!=null?money(fils(row.quoted_total)):null,agreementScope:'Current snapshot, not agreed amount at first confirmation'});
  const selected={placed:orders.filter(row=>inside(row.created_at,range)),confirmations:orders.filter(row=>inside(row.first_confirmed_at,range)),cancellations:orders.filter(row=>inside(row.cancelled_at,range))};
  const drilldowns=Object.fromEntries(Object.entries(selected).map(([key,rows])=>[key,{total:rows.length,rows:rows.slice(0,100).map(orderRow),truncated:rows.length>100}]));
  drilldowns.collections={total:current.collections.count,rows:payments.filter(row=>row.verified&&row.currency==='KWD'&&inside(row.created_at,range)).slice(0,100).map(row=>({paymentId:row.id,orderId:byOrder.get(row.order_id)?.order_number,nativeOrderId:row.order_id,effectiveAt:row.created_at,evidenceReference:row.provider_invoice_id,value:money(fils(row.amount))}))};
  const heatmap=Array.from({length:7*24},(_,index)=>({weekday:Math.floor(index/24),hour:index%24,placed:0}));
  for(const row of selected.placed){const local=new Date(+new Date(row.created_at)+3*3600000);heatmap[local.getUTCDay()*24+local.getUTCHours()].placed++;}
  return {range,priorRange,generatedAt:new Date(now).toISOString(),currency:'KWD',current,prior,series:seriesFor(orders,payments,returns,range),priorSeries:seriesFor(orders,payments,returns,priorRange),pipeline,products:productRows,
   returns:{...current.returns,statuses:Object.entries(returns.filter(row=>inside(row.created_at,range)).reduce((result,row)=>(result[row.status]=(result[row.status]||0)+1,result),{})).map(([status,count])=>({status,count})),rows:returns.filter(row=>inside(row.created_at,range)).slice(0,100).map(({items,...row})=>({...row,items:(items||[]).reduce((sum,item)=>sum+Number(item.quantity||0),0)}))},
   traffic:{enabled:analytics.enabled===true,status:analytics.enabled===true?'partial':(firstVisit.first_recorded_at?'disabled':'unavailable'),views:analytics.enabled===true||firstVisit.first_recorded_at?trafficTotals.views:null,anonymousSessions:analytics.enabled===true||firstVisit.first_recorded_at?trafficTotals.sessions:null,priorViews:analytics.enabled===true||firstVisit.first_recorded_at?trafficTotals.prior_views:null,priorAnonymousSessions:analytics.enabled===true||firstVisit.first_recorded_at?trafficTotals.prior_sessions:null,days:trafficDays,pages,pagesLimit:100,pagesCoverage:'Top 100 recorded paths; totals include all paths',...firstVisit,retentionDays:90,identity:'Distinct ephemeral anonymous session IDs; not identifiable people or persistent cross-device visitors'},
   inventory,heatmap,drilldowns,
   coverage:{placed:{status:current.placed.pricedCount===current.placed.count?'complete':'partial',priced:current.placed.pricedCount,total:current.placed.count},
    confirmations:{status:'partial',amountStatus:'unavailable',reason:'History identifies explicit first confirmation times but stores no agreed amount snapshot at that moment. Current agreement value is a separate snapshot; no historical confirmation value or AOV is inferred.'},
    collections:{status:paidLegacy.length||payments.some(row=>!row.verified)?'partial':'complete',excludedLegacyLabels:paidLegacy.length,unlinkedLedgerEntries:payments.filter(row=>!row.verified).length,proof:'SUCCESS WhatsApp payment with deterministic manual reference, matching PAID history/admin actor and audit in the same transaction timestamp; operator attestation, not bank or receipt verification',reversals:'Unavailable: no audited manual reversal ledger; gross collections only'},
    currencies:{included:'KWD',excludedOrders:orders.filter(row=>row.currency!=='KWD').length,excludedPayments:payments.filter(row=>row.currency!=='KWD').length},
    traffic:{status:analytics.enabled===true||firstVisit.first_recorded_at?'partial':'unavailable',reason:'Counting is optional; capture enabled intervals are not fully persisted, DNT/GPC are excluded and raw events are retained for at most 90 days. Recorded zero does not prove complete tracking.'},
    funnel:{status:'unavailable',reason:'No persisted linked product/bag/checkout/order session milestones.'},sources:{status:'unavailable',reason:'No persisted referrer/UTM attribution on orders or visits.'},retention:{status:'unavailable',reason:'No complete first-confirmation amount/identity cohort history; no guessed guest merges.'},
    mostViewed:{status:'unavailable',reason:'Page counts are available by path; exact finish product-view events are not stored.'},delivery:{status:'partial',reason:'Current fulfilled labels are retained; historical fulfilled alone is not independent courier or delivery evidence.'},
    scope:'Manual WhatsApp orders only. Redacted customer records retain financial totals; reports contain no customer contact or private notes.'}
  };
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
async function workspaceSummary(actor,connection=db){
 const account=require('./storefront-staff').account(actor),owner=['ADMIN','SUPER_ADMIN'].includes(actor.role),result={role:actor.role,generatedAt:new Date().toISOString(),capabilities:{financialReports:owner,orders:account.tabs.includes('orders'),catalogue:account.tabs.includes('products'),system:actor.role==='SUPER_ADMIN'}};
 if(result.capabilities.orders)result.queues=(await connection.query("SELECT COALESCE(whatsapp_status,'unknown') AS stage,COUNT(*)::int count,MIN(created_at) AS oldest FROM orders WHERE payment_method='WHATSAPP' AND customer_details_deleted_at IS NULL GROUP BY whatsapp_status ORDER BY stage")).rows;
 if(result.capabilities.catalogue)result.inventory=await stockSnapshot(connection);
 if(result.capabilities.system)result.system={backup:{lastCreatedAt:(await connection.query("SELECT MAX(created_at) AS date FROM admin_audit_log WHERE action='backup.created'")).rows[0].date,verification:'Unavailable: creation/download is not a verified restore'},audit:{recordedEvents:(await connection.query('SELECT COUNT(*)::int count FROM admin_audit_log')).rows[0].count},serviceHealth:{status:'unavailable',reason:'No persisted health monitoring telemetry'}};
 return result;
}
async function orderHistory(number,actor,connection=db){
 if(!require('./storefront-staff').account(actor).tabs.includes('orders'))fail('Order history requires order access.',403);
 if(typeof number!=='string'||number.length>80)fail('Choose a valid order reference.');
 const order=(await connection.query("SELECT id,order_number,whatsapp_status,currency FROM orders WHERE order_number=$1 AND payment_method='WHATSAPP'",[number])).rows[0];
 if(!order)fail('Order not found.',404);
 const events=(await connection.query(`SELECT h.id,h.new_status,h.created_at,h.changed_by_admin_id,u.name AS actor_name,COUNT(*) OVER()::int total
  FROM order_status_history h LEFT JOIN admin_users u ON u.id=h.changed_by_admin_id WHERE h.order_id=$1 ORDER BY h.created_at,h.id LIMIT 500`,[order.id])).rows;
 const payments=(await connection.query(`SELECT p.amount,p.currency,p.created_at,p.provider_invoice_id,(${evidenceSql}) AS verified,
  (SELECT u.name FROM order_status_history h JOIN admin_users u ON u.id=h.changed_by_admin_id
   WHERE h.order_id=p.order_id AND h.new_status='PAID' AND h.created_at=p.created_at ORDER BY h.id LIMIT 1) AS actor_name
  FROM payments p WHERE p.order_id=$1 AND p.provider='whatsapp' AND p.status='SUCCESS' ORDER BY p.id`,[order.id])).rows;
 const delivery=(await connection.query("SELECT a.created_at,u.name actor FROM admin_audit_log a LEFT JOIN admin_users u ON u.id=a.admin_id WHERE a.entity_id=$1 AND a.action='whatsapp.request.update' AND a.details->>'deliveryConfirmed'='true' ORDER BY a.created_at DESC,a.id DESC LIMIT 1",[String(order.id)])).rows[0];
 const verified=payments.find(row=>row.verified),descriptions={PENDING_PAYMENT:'Order request saved',AWAITING_WHATSAPP:'Order request saved',CONFIRMED:'Confirmation recorded',AWAITING_PAYMENT:'Awaiting payment recorded',PAID:'Payment status recorded',FULFILLED:'Delivery status recorded',DELIVERED:'Delivery status recorded',CANCELLED:'Cancellation recorded',PROCESSING:'Processing status recorded',OUT_FOR_DELIVERY:'Dispatch status recorded',READY_FOR_DELIVERY:'Ready status recorded',RETURNED:'Return status recorded'};
 return {orderId:order.order_number,deliveryEvidence:delivery?{state:'operator-attested',at:delivery.created_at,actor:delivery.actor||'Former administrator',scope:'Administrator confirmed receipt; no independent courier proof'}:{state:order.whatsapp_status==='fulfilled'?'legacy-fulfilled':'not-recorded'},
  events:events.map(row=>({id:row.id,status:Object.hasOwn(descriptions,row.new_status)?row.new_status:'UNKNOWN',description:descriptions[row.new_status]||'Historical status recorded',at:row.created_at,actor:row.changed_by_admin_id?{id:row.changed_by_admin_id,name:row.actor_name||'Former administrator'}:null})),
  coverage:{status:events.length?'partial':'unavailable',total:events[0]?.total||0,truncated:(events[0]?.total||0)>events.length,reason:'Recorded status history only. No message delivery, courier evidence or agreed amount at first confirmation is inferred.'},
  collectionEvidence:verified?{state:'operator-attested',actor:verified.actor_name||'Administrator',at:verified.created_at,money:{...money(fils(verified.amount)),currency:verified.currency},reference:verified.provider_invoice_id,evidenceType:'Manual administrator attestation linked to payment, status history and audit; not bank or receipt proof'}:
   {state:['paid','fulfilled'].includes(order.whatsapp_status)?'legacy-paid-unverified':'not-recorded',evidenceType:'No matching audited manual payment attestation',at:null,money:null}
 };
}
function csv(report,kind='series'){
 let rows;
 if(kind==='series')rows=[['date','placed_orders','priced_placed_orders','known_placed_KWD','explicit_confirmations','historical_confirmed_KWD','linked_manual_collections','gross_manual_collections_KWD','cancellations','return_cases'],...report.series.map(row=>[row.date,row.placedCount,row.placedPricedCount,row.placedValue?.amount??'',row.recordedConfirmations,'',row.collectionsCount,row.collectionsValue.amount,row.cancellations,row.returnCases])];
 else if(kind==='products')rows=[['SKU','product_id','variant_id','model','placed_units','explicit_confirmed_units','known_placed_line_KWD','known_confirmed_line_KWD'],...report.products.map(row=>[row.sku,row.productId,row.variantId,row.name,row.placedUnits,row.confirmedUnits,row.placedKnownValue?.amount??'',row.confirmedKnownLineValue?.amount??''])];
 else if(kind==='traffic')rows=[['local_date','recorded_page_views','distinct_daily_anonymous_sessions'],...report.traffic.days.filter(row=>row.date>=report.range.startDate&&row.date<=report.range.endDate).map(row=>[row.date,row.views,row.sessions])];
 else fail('Choose a supported report export.');
 const cell=value=>{let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
 return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
module.exports={reporting,workspaceSummary,orderHistory,csv,fils,money,evidenceSql};
