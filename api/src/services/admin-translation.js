const db=require('../db'),{fail}=require('../utils/http');
const glossary=new Map();
for(const item of Object.values(require('../../../web/src/data/watch-display-names.json'))){if(item.name?.length===2)glossary.set(item.name[0],item.name[1]);}
for(const pair of [['Silver','فضي'],['Gold','ذهبي'],['Black','أسود'],['Blue','أزرق'],['Green','أخضر'],['White','أبيض'],['Pink','وردي'],['Brown','بني'],['Grey','رمادي'],['Rose gold','ذهبي وردي'],['Two-tone','ثنائي اللون'],['Diamond Milano','دايموند ميلانو'],['Time Me','تايم مي']])glossary.set(...pair);
const digits=text=>String(text).replace(/[٠-٩]/g,x=>x.charCodeAt(0)-1632).replace(/[۰-۹]/g,x=>x.charCodeAt(0)-1776);
function fields(body){
 if(!body||!Array.isArray(body.fields)||!body.fields.length||body.fields.length>8)fail('Translate between one and eight text fields.');
 const seen=new Set(),values=body.fields.map(row=>{if(!row||typeof row.key!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(row.key)||seen.has(row.key)||typeof row.text!=='string'||!row.text.trim()||row.text.length>1200||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(row.text))fail('Check the English product text.');seen.add(row.key);return {key:row.key,text:row.text.trim()};});
 if(values.reduce((n,row)=>n+row.text.length,0)>4000)fail('Translate a shorter section at a time.');return values;
}
function verify(source,translated){
 if(typeof translated!=='string'||translated.length>5000||!translated.trim())fail('Arabic translation could not be checked. Your English text is unchanged.',502);
 const codes=source.match(/\bDM-\d{3}-\d{2}(?:-B)?\b/g)||[];if(codes.some(code=>!translated.includes(code)))fail('The translation changed a product reference. Please edit Arabic manually.',502);
 const numbers=text=>(digits(text).match(/\d+(?:[.,]\d+)*/g)||[]).sort();
 if(JSON.stringify(numbers(source))!==JSON.stringify(numbers(translated)))fail('The translation changed a number. Please edit this Arabic text manually.',502);
 if(/[A-Za-z]/.test(source)&&!/[\u0600-\u06ff]/.test(translated))fail('Arabic translation is incomplete.',502);
 return translated.trim();
}
async function reserve(characters,calls){
 const client=await db.pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(5091030)');const key='admin_translation_daily_usage',today=new Date().toISOString().slice(0,10),row=(await client.query('SELECT value FROM store_settings WHERE key=$1 FOR UPDATE',[key])).rows[0]?.value;const used=row?.date===today?Number(row.characters)||0:0,requests=row?.date===today?Number(row.calls)||0:0;if(used+characters>20000||requests+calls>100)fail('Today’s translation limit is reached. You can keep editing or enter Arabic manually.',429);await client.query('INSERT INTO store_settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value',[key,JSON.stringify({date:today,characters:used+characters,calls:requests+calls})]);await client.query('COMMIT');}catch(e){await client.query('ROLLBACK');throw e}finally{client.release();}
}
async function translate(body){
 const rows=fields(body),remote=rows.filter(row=>!glossary.has(row.text)),results=new Map(rows.filter(row=>glossary.has(row.text)).map(row=>[row.key,glossary.get(row.text)]));
 if(remote.length){
  const preview=process.env.NODE_ENV==='test'&&process.env.ADMIN_TRANSLATION_PREVIEW_ORIGIN;
  const origin=new URL(preview||process.env.FRONTEND_URL||'https://diamondmilano.com');
  if(preview?(origin.protocol!=='http:'||origin.hostname!=='127.0.0.1'):(origin.protocol!=='https:'||origin.origin!==process.env.FRONTEND_URL))fail('Arabic translation is not configured. Your English draft can still be saved.',503);
  if(!process.env.R2_GATEWAY_SECRET)fail('Arabic translation is not configured. Your English draft can still be saved.',503);
  await reserve(remote.reduce((n,row)=>n+row.text.length,0),remote.length);
  let response,data;try{response=await fetch(origin.origin+'/__translate',{method:'POST',headers:{Authorization:'Bearer '+process.env.R2_GATEWAY_SECRET,'Content-Type':'application/json'},body:JSON.stringify({texts:remote.map(row=>row.text)}),signal:AbortSignal.timeout(35000),redirect:'error'});data=await response.json();}catch{fail('Arabic translation is temporarily unavailable. Your English text is safe.',503);}
  if(!response.ok||!Array.isArray(data.translations)||data.translations.length!==remote.length)fail('Arabic translation is temporarily unavailable. Your English text is safe.',503);
  remote.forEach((row,index)=>results.set(row.key,verify(row.text,data.translations[index])));
 }
 return {fields:rows.map(row=>({key:row.key,text:results.get(row.key)})),reviewRequired:true};
}
module.exports={translate,fields,verify};
