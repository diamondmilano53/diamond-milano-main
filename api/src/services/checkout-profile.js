const crypto=require('node:crypto'),db=require('../db'),auth=require('../middleware/auth'),{fail}=require('../utils/http');
const name=()=>process.env.NODE_ENV==='production'?'__Host-dm_checkout':'dm_checkout';
const options=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:30*86400000});
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
function key(req,res){
 let value=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name()+'='))?.slice(name().length+1);
 if(!/^[a-f0-9]{64}$/.test(value||''))value=crypto.randomBytes(32).toString('hex');
 res.cookie(name(),value,options());return hash(value);
}
function clear(res){res.clearCookie(name(),options())}
async function restore(req,res){
 const token=key(req,res),user=(await db.query("SELECT * FROM customers WHERE checkout_key=$1 AND checkout_expires_at>NOW() AND checkout_account=true AND status='ACTIVE'",[token])).rows[0];
 if(!user)return null;
 require('../routes/auth').cookie(res,auth.issue(user,'customer'));
 const {password_hash,checkout_key,token_version,...safe}=user;void password_hash;void checkout_key;void token_version;return safe;
}
async function save(client,details,customerId,token){
 if(!customerId){
  if((await require('./commerce-settings').getSettings('accounts',client)).registration_enabled===false)fail('Account saving is unavailable. Continue without saving your details.',403);
  if(!token)fail('Open checkout again to save your details.');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['checkout-profile:'+token]);
  await client.query('UPDATE customers SET checkout_key=NULL,checkout_expires_at=NULL WHERE checkout_key=$1 AND checkout_expires_at<=NOW()',[token]);
  let user=(await client.query("SELECT id FROM customers WHERE checkout_key=$1 AND checkout_expires_at>NOW() AND status='ACTIVE' FOR UPDATE",[token])).rows[0];
  if(!user){
   const password=await require('./passwords').hash(crypto.randomBytes(40).toString('base64url'));
   user=(await client.query("INSERT INTO customers(name,email,password_hash,checkout_account,checkout_key,checkout_expires_at) VALUES($1,NULL,$2,true,$3,NOW()+INTERVAL '30 days') RETURNING id",[details.fullName,password,token])).rows[0];
  }
  customerId=user.id;
 }
 await client.query('SELECT id FROM customers WHERE id=$1 FOR UPDATE',[customerId]);
 await client.query('UPDATE customers SET name=$2,phone=$3,contact_email=$4,profile_completed=true,updated_at=NOW() WHERE id=$1',[customerId,details.fullName,details.phone,details.email||'']);
 const previous=(await client.query('SELECT id FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC,id DESC LIMIT 1',[customerId])).rows[0];
 await client.query('UPDATE customer_addresses SET is_default=false WHERE customer_id=$1',[customerId]);
 const fields={label:'Home',country:details.country,region:details.city,area:details.area,block:details.block,street:details.street,building:details.building,floor:details.floor,apartment:details.unit,postal_code:details.postal,notes:details.notes,is_default:true},keys=Object.keys(fields),values=Object.values(fields);
 if(previous)await client.query(`UPDATE customer_addresses SET ${keys.map((k,i)=>k+'=$'+(i+1)).join(',')} WHERE id=$${values.length+1} AND customer_id=$${values.length+2}`,[...values,previous.id,customerId]);
 else await client.query(`INSERT INTO customer_addresses(${keys.join(',')},customer_id) VALUES(${keys.map((_,i)=>'$'+(i+1)).join(',')},$${values.length+1})`,[...values,customerId]);
 return customerId;
}
module.exports={key,clear,restore,save};
