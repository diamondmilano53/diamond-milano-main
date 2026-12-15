const crypto=require('node:crypto'),db=require('../db'),transport=require('./push-transport'),{fail}=require('../utils/http');
const roles=new Set(['SUPER_ADMIN','ADMIN','ORDER_MANAGER']);
let running=null,timer=null,wakeRequested=false;
function configuration(){
 if(process.env.ORDER_PUSH_ENABLED!=='true')return null;
 const publicKey=process.env.ORDER_PUSH_VAPID_PUBLIC_KEY||'',privateKey=process.env.ORDER_PUSH_VAPID_PRIVATE_KEY||'';
 try{const pair=crypto.createECDH('prime256v1');pair.setPrivateKey(Buffer.from(privateKey,'base64url'));if(pair.getPublicKey().toString('base64url')!==publicKey)return null;}catch{return null;}
 const subject=process.env.ORDER_PUSH_VAPID_SUBJECT||'https://diamondmilano.com';
 if(!/^https:\/\/[^\s]+$|^mailto:[^\s@]+@[^\s@]+$/.test(subject))return null;
 return {subject,publicKey,privateKey};
}
function subscription(input){
 if(!input||typeof input.endpoint!=='string'||input.endpoint.length>2048)fail('A browser push subscription is required.');
 let url;try{url=new URL(input.endpoint);}catch{fail('Invalid browser push endpoint.');}
 const host=url.hostname;
 const allowed=host==='fcm.googleapis.com'||host==='updates.push.services.mozilla.com'||host==='web.push.apple.com'||/^[a-z0-9-]+\.notify\.windows\.com$/.test(host);
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash||!allowed||url.pathname==='/')fail('Unsupported browser push endpoint.');
 const keys=input.keys;
 if(!keys||typeof keys.p256dh!=='string'||typeof keys.auth!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(keys.p256dh)||! /^[A-Za-z0-9_-]{22}$/.test(keys.auth))fail('Invalid browser subscription keys.');
 try{crypto.ECDH.convertKey(Buffer.from(keys.p256dh,'base64url'),'prime256v1');}catch{fail('Invalid browser subscription key.');}
 return {endpoint:url.href,expirationTime:null,keys:{p256dh:keys.p256dh,auth:keys.auth}};
}
function allowed(actor){if(!actor||actor.status==='INACTIVE'||!roles.has(actor.role))fail('Order permission is required.',403);}
async function devices(actor){allowed(actor);return {available:!!configuration(),publicKey:configuration()?.publicKey||'',devices:(await db.query('SELECT id,label,enabled,created_at,expires_at,(token_version=$2 AND expires_at>NOW()) valid FROM admin_push_devices WHERE admin_id=$1 ORDER BY created_at DESC',[actor.id,actor.token_version||0])).rows};}
async function enroll(actor,body){
 allowed(actor);if(!configuration())fail('Order alerts are not configured on this preview.',503);
 const value=subscription(body.subscription),hash=crypto.createHash('sha256').update(value.endpoint).digest('hex'),label=typeof body.label==='string'?body.label.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,60):'Browser device';
 const client=await db.pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['push:'+hash]);
 const user=(await client.query('SELECT * FROM admin_users WHERE id=$1 FOR UPDATE',[actor.id])).rows[0];allowed(user);if(user.token_version!==actor.token_version)fail('Sign in again.',401);
 let row=(await client.query('SELECT * FROM admin_push_devices WHERE endpoint_hash=$1 FOR UPDATE',[hash])).rows[0];
 if(!row&&(await client.query('SELECT COUNT(*)::int n FROM admin_push_devices WHERE admin_id=$1 AND enabled AND expires_at>NOW()',[actor.id])).rows[0].n>=10)fail('Revoke an old device before adding another.',409);
 if(row){if(row.admin_id!==actor.id||row.token_version!==user.token_version||!row.enabled)await client.query("UPDATE admin_push_outbox SET status='cancelled',lease_until=NULL WHERE device_id=$1 AND status IN ('queued','sending')",[row.id]);row=(await client.query("UPDATE admin_push_devices SET admin_id=$2,subscription=$3,label=$4,token_version=$5,enabled=true,updated_at=NOW(),expires_at=NOW()+INTERVAL '30 days' WHERE id=$1 RETURNING id,label",[row.id,actor.id,JSON.stringify(value),label||'Browser device',user.token_version])).rows[0];}
 else row=(await client.query('INSERT INTO admin_push_devices(id,admin_id,endpoint_hash,subscription,label,token_version) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,label',[crypto.randomUUID(),actor.id,hash,JSON.stringify(value),label||'Browser device',user.token_version])).rows[0];
 await require('./commerce-settings').audit(actor.id,'order-alert.device.enabled',row.id,{},client);await client.query('COMMIT');return row;
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
async function revoke(actor,id){allowed(actor);if(!/^[a-f0-9-]{36}$/i.test(id))fail('Invalid device.');const result=await db.query('UPDATE admin_push_devices SET enabled=false,subscription=$3,updated_at=NOW() WHERE id=$1 AND admin_id=$2 RETURNING id',[id,actor.id,JSON.stringify({})]);if(!result.rows.length)fail('Device not found.',404);await db.query("UPDATE admin_push_outbox SET status='cancelled',lease_until=NULL WHERE device_id=$1 AND status IN ('queued','sending')",[id]);await require('./commerce-settings').audit(actor.id,'order-alert.device.disabled',id,{});return {disabled:true};}
async function enqueue(order,client){
 if(!configuration())return;
 // A notification integration failure must not undo a successfully saved request.
 await client.query('SAVEPOINT order_push_enqueue');try{
  const rows=(await client.query("SELECT d.id FROM admin_push_devices d JOIN admin_users u ON u.id=d.admin_id WHERE d.enabled AND d.expires_at>NOW() AND d.token_version=u.token_version AND u.status='ACTIVE' AND u.role=ANY($1::text[])",[[...roles]])).rows;
  for(const row of rows)await client.query("INSERT INTO admin_push_outbox(id,event_key,device_id,order_id,kind) VALUES($1,$2,$3,$4,'order-request') ON CONFLICT(event_key,device_id) DO NOTHING",[crypto.randomUUID(),'order:'+order.id,row.id,order.id]);
  await client.query('RELEASE SAVEPOINT order_push_enqueue');
 }catch{await client.query('ROLLBACK TO SAVEPOINT order_push_enqueue');await client.query('RELEASE SAVEPOINT order_push_enqueue');console.warn('Order alert could not be queued; checkout remains saved.');}
}
async function test(actor,id){allowed(actor);if(!configuration())fail('Order alerts are unavailable.',503);if(typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id))fail('Invalid device.');const d=(await db.query('SELECT id FROM admin_push_devices WHERE id=$1 AND admin_id=$2 AND enabled AND token_version=$3 AND expires_at>NOW()',[id,actor.id,actor.token_version])).rows[0];if(!d)fail('Enable this device first.',409);const event=crypto.randomUUID();await db.query("INSERT INTO admin_push_outbox(id,event_key,device_id,kind) VALUES($1,$2,$3,'test')",[event,'test:'+event,id]);await require('./commerce-settings').audit(actor.id,'order-alert.test.queued',id,{});kick();return {queued:true};}
async function drain(){
 const config=configuration();if(!config)return;
 await db.query("UPDATE admin_push_outbox SET status='queued' WHERE status='sending' AND lease_until<NOW()");
 for(let n=0;n<20;n++){
  const client=await db.pool.connect();let job;
  try{await client.query('BEGIN');job=(await client.query("SELECT * FROM admin_push_outbox WHERE status='queued' AND next_attempt_at<=NOW() ORDER BY created_at,id FOR UPDATE SKIP LOCKED LIMIT 1")).rows[0];if(job)await client.query("UPDATE admin_push_outbox SET status='sending',attempts=attempts+1,lease_until=NOW()+INTERVAL '60 seconds' WHERE id=$1",[job.id]);await client.query('COMMIT');}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  if(!job)break;
  const d=(await db.query('SELECT d.*,u.role,u.status staff_status,u.token_version current_version FROM admin_push_devices d JOIN admin_users u ON u.id=d.admin_id WHERE d.id=$1',[job.device_id])).rows[0];
  if(!d?.enabled||new Date(d.expires_at)<=new Date()||d.staff_status!=='ACTIVE'||!roles.has(d.role)||d.token_version!==d.current_version||Date.now()-new Date(job.created_at).getTime()>86400000){await db.query("UPDATE admin_push_outbox SET status='cancelled',lease_until=NULL WHERE id=$1",[job.id]);continue;}
  const order=job.order_id?(await db.query('SELECT order_number FROM orders WHERE id=$1 AND customer_details_deleted_at IS NULL',[job.order_id])).rows[0]:null;
  if(job.kind==='order-request'&&!order){await db.query("UPDATE admin_push_outbox SET status='cancelled',lease_until=NULL WHERE id=$1",[job.id]);continue;}
  const dashboard=require('./storefront-staff').roles[d.role].path;
  const payload={id:job.id,kind:job.kind,dashboard,...(order?{order:order.order_number}:{})};
  try{
   const value=subscription(d.subscription);await transport.send(value,JSON.stringify(payload),{vapidDetails:config,TTL:86400,urgency:'high',topic:job.id.replaceAll('-',''),timeout:5000});
   await db.query("UPDATE admin_push_outbox SET status='sent',sent_at=NOW(),lease_until=NULL WHERE id=$1 AND status='sending'",[job.id]);
  }catch(error){
   const gone=[404,410].includes(error.statusCode),attempts=job.attempts+1;
   if(gone)await db.query('UPDATE admin_push_devices SET enabled=false,subscription=$2 WHERE id=$1',[d.id,JSON.stringify({})]);
   await db.query("UPDATE admin_push_outbox SET status=$2,lease_until=NULL,next_attempt_at=NOW()+$3*INTERVAL '1 second' WHERE id=$1 AND status='sending'",[job.id,gone?'cancelled':attempts>=5?'failed':'queued',Math.min(300,10*2**(attempts-1))]);
  }
 }
 await db.query("DELETE FROM admin_push_outbox WHERE created_at<NOW()-INTERVAL '7 days' AND status IN ('sent','cancelled','failed')");
 const next=(await db.query("SELECT MIN(next_attempt_at) at FROM admin_push_outbox WHERE status='queued'")).rows[0]?.at;
 if(next){clearTimeout(timer);timer=setTimeout(kick,Math.max(1000,new Date(next).getTime()-Date.now()));timer.unref?.();}
}
function kick(){if(!configuration())return;wakeRequested=true;if(running)return running;running=(async()=>{do{wakeRequested=false;await drain();}while(wakeRequested&&configuration());})().catch(()=>{console.warn('Order alert delivery deferred; checkout is unaffected.');}).finally(()=>{running=null;});return running;}
function stop(){clearTimeout(timer);timer=null;}
module.exports={configuration,subscription,devices,enroll,revoke,enqueue,test,kick,stop};
