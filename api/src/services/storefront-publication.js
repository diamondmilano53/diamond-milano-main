const db=require('../db'),publicCatalogue=require('./public-catalogue');
const KEY='storefront_publication';let queue=Promise.resolve(),retryTimer=null,retries=0;
function enabled(){return process.env.MEDIA_PROVIDER==='r2'&&Boolean(process.env.FRONTEND_URL&&process.env.R2_GATEWAY_SECRET);}
async function publishOnce(){
 const client=await db.pool.connect();let locked=false,transaction=false;
 try{
  await client.query('SELECT pg_advisory_lock(5091041)');locked=true;
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');transaction=true;
  const {rows}=await client.query("INSERT INTO store_settings(key,value) VALUES($1,'{\"revision\":1,\"pending\":true}'::jsonb) ON CONFLICT(key) DO UPDATE SET value=store_settings.value||jsonb_build_object('revision',COALESCE((store_settings.value->>'revision')::bigint,0)+1,'pending',true),updated_at=NOW() RETURNING value",[KEY]);
  let reads=Promise.resolve();
  const serialized={query:(...args)=>{const result=reads.then(()=>client.query(...args));reads=result;return result}};
  const revision=Number(rows[0].value.revision),catalogue=await publicCatalogue.load(serialized);
  await client.query('COMMIT');transaction=false;
  const origin=new URL(process.env.FRONTEND_URL);if(origin.protocol!=='https:'||origin.origin!==process.env.FRONTEND_URL)throw Error('Configure the HTTPS storefront origin.');
  const response=await fetch(origin.origin+'/__catalogue/publish',{method:'PUT',redirect:'error',headers:{Authorization:'Bearer '+process.env.R2_GATEWAY_SECRET,'Content-Type':'application/json'},body:JSON.stringify({version:1,revision,publishedAt:new Date().toISOString(),catalogue}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Public catalogue publication returned HTTP '+response.status);
  const result=await response.json();if(result.revision!==revision)throw Error('Public catalogue revision did not match.');
  await client.query("UPDATE store_settings SET value=value||jsonb_build_object('publishedRevision',$2::bigint,'pending',false,'publishedAt',$3::text),updated_at=NOW() WHERE key=$1",[KEY,revision,new Date().toISOString()]);
  return {published:true,revision};
 }catch(error){if(transaction)await client.query('ROLLBACK').catch(()=>{});throw error}
 finally{if(locked)await client.query('SELECT pg_advisory_unlock(5091041)').catch(()=>{});client.release()}
}
function scheduleRetry(){
 if(retryTimer||retries>=3)return;
 const delay=[5000,15000,45000][retries++];
 retryTimer=setTimeout(()=>{retryTimer=null;publish(true).catch(()=>{})},delay);retryTimer.unref?.();
}
function publish(retrying=false){
 if(!enabled())return Promise.resolve({published:false,disabled:true});
 if(!retrying){retries=0;clearTimeout(retryTimer);retryTimer=null}
 // Every successful save waits for its own publication. A new mutation cannot
 // attach to a publication whose snapshot was already read before that write.
 const operation=queue.then(publishOnce);queue=operation.catch(()=>{});
 return operation.catch(error=>{scheduleRetry();throw error});
}
function affectsPublicCatalogue(path){
 path=path.replace(/^\/api\/storefront\/admin\/native(?=\/)/,'/api/admin');
 return /^\/api\/(?:products|categories|brands|checkout|orders|payments|returns)(?:\/|$)/.test(path)||
  /^\/api\/admin\/(?:products|categories|brands|settings|orders|payments|returns|refunds|inventory|media)(?:\/|$)/.test(path)||
  /^\/api\/storefront\/admin\/(?:products|settings|orders)(?:\/|$)/.test(path)||
  /^\/api\/storefront\/admin\/control\/(?:content|traffic|catalogue-workspace|editor|inventory|orders|returns)(?:\/|$)/.test(path);
}
module.exports={enabled,publish,affectsPublicCatalogue};
