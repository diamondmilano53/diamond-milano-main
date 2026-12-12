const router=require('express').Router(),db=require('../db'),{fail,address,phone}=require('../services/commerce-quote');
router.get('/me',async(req,res)=>res.json({customer:req.customer,address:(await db.query('SELECT * FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC,id DESC LIMIT 1',[req.customer.id])).rows[0]||null}));
router.post('/sign-in',require('../middleware/rate-limit')(8,600000),async(req,res)=>{
 if(!req.customer.checkout_account)fail('This account already has sign-in details.',409);
 const email=require('./auth').email(req.body.email);
 if(email.endsWith('@owners.diamond-milano.local')||(await db.query('SELECT 1 FROM admin_users WHERE email=$1',[email])).rows.length)fail('Choose a different email address.',409);
 if((await db.query('SELECT 1 FROM customers WHERE email=$1 AND id<>$2',[email,req.customer.id])).rows.length)fail('That email already has an account. Sign in to that account instead.',409);
 const hash=await require('../services/passwords').hash(require('./auth').password(req.body.password));
 const user=(await db.query('UPDATE customers SET email=$2,password_hash=$3,checkout_account=false,checkout_key=NULL,checkout_expires_at=NULL,token_version=token_version+1 WHERE id=$1 AND checkout_account=true RETURNING *',[req.customer.id,email,hash])).rows[0];
 if(!user)fail('Refresh your account and try again.',409);
 require('../services/checkout-profile').clear(res);require('./auth').cookie(res,require('../middleware/auth').issue(user,'customer'));
 res.json({customer:{id:user.id,name:user.name,email:user.email,phone:user.phone,contact_email:user.contact_email,profile_completed:user.profile_completed,checkout_account:false}});
});
router.patch('/me',async(req,res)=>{const name=String(req.body.name??req.customer.name).trim();if(!name||name.length>150)fail('Name required');const p=req.body.phone?phone(req.body.phone):req.customer.phone;res.json({customer:(await db.query('UPDATE customers SET name=$1,phone=$2,updated_at=NOW() WHERE id=$3 RETURNING id,name,email,phone',[name,p,req.customer.id])).rows[0]});});
router.put('/profile',async(req,res)=>{
 const name=String(req.body.name||'').trim();if(!name||name.length>150)fail('Enter your full name.');const p=phone(req.body.phone),a=address(req.body.address);
 if(!a.country||!a.region)fail('Enter your country and city.');
 const client=await db.pool.connect();try{
  await client.query('BEGIN');await client.query('SELECT id FROM customers WHERE id=$1 FOR UPDATE',[req.customer.id]);
  const existing=(await client.query('SELECT id FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC,id DESC LIMIT 1',[req.customer.id])).rows[0];
  await client.query('UPDATE customer_addresses SET is_default=false WHERE customer_id=$1',[req.customer.id]);
  const fields={label:'Home',...a,is_default:true},keys=Object.keys(fields),values=Object.values(fields);let saved;
  if(existing){saved=(await client.query(`UPDATE customer_addresses SET ${keys.map((k,i)=>k+'=$'+(i+1)).join(',')} WHERE id=$${values.length+1} AND customer_id=$${values.length+2} RETURNING *`,[...values,existing.id,req.customer.id])).rows[0]}
  else saved=(await client.query(`INSERT INTO customer_addresses(${keys.join(',')},customer_id) VALUES(${keys.map((_,i)=>'$'+(i+1)).join(',')},$${values.length+1}) RETURNING *`,[...values,req.customer.id])).rows[0];
  const customer=(await client.query('UPDATE customers SET name=$1,phone=$2,profile_completed=true,updated_at=NOW() WHERE id=$3 RETURNING id,name,email,phone,profile_completed',[name,p,req.customer.id])).rows[0];
  await client.query('COMMIT');res.json({customer,address:saved});
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
});
router.get('/addresses',async(req,res)=>res.json((await db.query('SELECT * FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC,id DESC',[req.customer.id])).rows));
async function save(req,res){const a=address(req.body),fields={label:String(req.body.label||'Home').slice(0,100),...a,is_default:req.body.is_default===true};const client=await db.pool.connect();try{await client.query('BEGIN');await client.query('SELECT id FROM customers WHERE id=$1 FOR UPDATE',[req.customer.id]);if(fields.is_default)await client.query('UPDATE customer_addresses SET is_default=false WHERE customer_id=$1',[req.customer.id]);let result;if(req.params.id){const values=Object.values(fields);values.push(Number(req.params.id)||0,req.customer.id);result=await client.query(`UPDATE customer_addresses SET ${Object.keys(fields).map((k,i)=>k+'=$'+(i+1)).join(',')} WHERE id=$${values.length-1} AND customer_id=$${values.length} RETURNING *`,values);}else result=await client.query(`INSERT INTO customer_addresses(${Object.keys(fields).join(',')},customer_id) VALUES(${Object.keys(fields).map((_,i)=>'$'+(i+1)).join(',')},$${Object.keys(fields).length+1}) RETURNING *`,[...Object.values(fields),req.customer.id]);if(!result.rows.length)fail('Address not found',404);await client.query('COMMIT');res.json(result.rows[0]);}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}
router.post('/addresses',save);router.patch('/addresses/:id',save);router.delete('/addresses/:id',async(req,res)=>{const r=await db.query('DELETE FROM customer_addresses WHERE id=$1 AND customer_id=$2 RETURNING id',[Number(req.params.id)||0,req.customer.id]);if(!r.rows.length)fail('Address not found',404);res.json({success:true});});
router.get('/orders',async(req,res)=>res.json((await db.query('SELECT order_number,status,total_amount,currency,pricing_pending,quoted_total,whatsapp_status,created_at,delivery_estimated_from,delivery_estimated_to FROM orders WHERE customer_id=$1 ORDER BY id DESC LIMIT $2 OFFSET $3',[req.customer.id,...require('../utils/http').page(req.query)])).rows));
router.get('/orders/:number',async(req,res)=>{const order=(await db.query(`SELECT id,order_number,customer_name,customer_phone,customer_email,customer_address,currency,status,payment_method,total_amount,subtotal,delivery_fee,discount_amount,tax_amount,discount_details,tax_details,delivery_estimated_from,delivery_estimated_to,created_at,updated_at,whatsapp_status,pricing_pending,quoted_total,whatsapp_details,store_at_purchase FROM orders WHERE order_number=$1 AND customer_id=$2`,[req.params.number,req.customer.id])).rows[0];if(!order)fail('Order not found',404);res.json(await require('../services/order-view').view(order));});module.exports=router;
