const router=require('express').Router(),db=require('../db'),settings=require('../services/commerce-settings'),{fail}=require('../utils/http');
const access=tab=>(req,res,next)=>require('../services/storefront-staff').account(req.admin).tabs.includes(tab)?next():next(Object.assign(Error('Permission denied.'),{status:403}));
router.use((req,res,next)=>{res.set('Cache-Control','private,no-store');next()});
router.get('/buyer-profile/:identity',access('customers'),async(req,res)=>{
 const match=/^(account|guest-order):([1-9]\d{0,14})$/.exec(req.params.identity);if(!match)fail('Choose an existing customer identity.');
 const kind=match[1],id=Number(match[2]);if(!Number.isSafeInteger(id))fail('Invalid identity.');
 let contact,address,customerType;
 if(kind==='account'){
  const customer=(await db.query("SELECT id,name,phone,COALESCE(NULLIF(contact_email,''),email) email,(password_hash IS NOT NULL AND password_hash<>'') can_login FROM customers WHERE id=$1",[id])).rows[0];if(!customer)fail('Customer not found.',404);
  contact={name:customer.name,phone:customer.phone,email:customer.email?.endsWith('@checkout.invalid')?'':customer.email};customerType=customer.can_login?'registered':'device-account';
  address=(await db.query('SELECT country,region,area,block,street,building,floor,apartment,postal_code,notes FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC,id DESC LIMIT 1',[id])).rows[0]||{};
 }else{
  const order=(await db.query('SELECT customer_name,customer_phone,customer_email,whatsapp_details FROM orders WHERE id=$1 AND customer_details_deleted_at IS NULL AND customer_id IS NULL',[id])).rows[0];if(!order)fail('Guest request not found.',404);
  contact={name:order.customer_name,phone:order.customer_phone,email:order.customer_email};address=order.whatsapp_details||{};customerType='guest';
 }
 const where=kind==='account'?'customer_id=$1':'id=$1 AND customer_id IS NULL';
 const rows=(await db.query(`SELECT order_number,created_at,whatsapp_status,quoted_total,subtotal,pricing_pending,currency,customer_details_deleted_at,COUNT(*) OVER()::int total FROM orders WHERE ${where} ORDER BY created_at DESC,id DESC LIMIT 200`,[id])).rows;
 const summary=(await db.query(`SELECT COUNT(*)::int requests,COUNT(*) FILTER(WHERE whatsapp_status IN ('confirmed','awaiting-payment','paid','fulfilled') AND quoted_total IS NOT NULL AND currency='KWD')::int priced_confirmed,COALESCE(SUM(quoted_total) FILTER(WHERE whatsapp_status IN ('confirmed','awaiting-payment','paid','fulfilled') AND currency='KWD'),0)::text agreed_value FROM orders WHERE ${where}`,[id])).rows[0];
 await settings.audit(req.admin.id,'customer.profile.view',req.params.identity,{});
 res.json({identity:req.params.identity,customerType,contact,address,summary:{...summary,scope:'Current agreed KWD amounts across saved confirmed requests, not collected revenue'},orders:rows.map(row=>({id:row.order_number,created:row.created_at,status:row.whatsapp_status,agreedValue:row.quoted_total,placedValue:row.pricing_pending?null:row.subtotal,currency:row.currency,redacted:Boolean(row.customer_details_deleted_at)})),coverage:{total:rows[0]?.total||0,truncated:(rows[0]?.total||0)>rows.length,identity:'Exact saved account or single guest order; no fuzzy contact merging'}});
});
router.post('/record-export',async(req,res)=>{
 const workspace=req.body.workspace;if(!['orders','customers','returns','audit'].includes(workspace)||!require('../services/storefront-staff').account(req.admin).tabs.includes(workspace))fail('Export permission denied.',403);
 if(!Number.isInteger(req.body.rows)||req.body.rows<0||req.body.rows>500)fail('Choose a bounded export.');
 await settings.audit(req.admin.id,'workspace.export',workspace,{rows:req.body.rows,scope:'Current filtered rows; personal contact fields excluded'});res.json({success:true});
});
router.post('/order-contact/:number',access('orders'),async(req,res)=>{
 const key=req.body.requestKey;if(typeof key!=='string'||!/^[a-f0-9-]{36}$/i.test(key)||req.body.channel!=='whatsapp')fail('Choose a valid deliberate contact action.');
 const order=(await db.query("SELECT id FROM orders WHERE order_number=$1 AND payment_method='WHATSAPP' AND customer_details_deleted_at IS NULL",[req.params.number])).rows[0];if(!order)fail('Order not found.',404);
 const client=await db.pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['contact:'+key]);const exists=(await client.query("SELECT 1 FROM admin_audit_log WHERE action='order.contact.selected' AND entity_id=$1 AND details->>'requestKey'=$2",[String(order.id),key])).rows.length;if(!exists)await settings.audit(req.admin.id,'order.contact.selected',order.id,{channel:'whatsapp',requestKey:key,scope:'Link selected, message sending and delivery not verified'},client);await client.query('COMMIT');res.json({success:true});}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
});
module.exports=router;
