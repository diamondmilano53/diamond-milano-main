// Read-only inventory for comparing a frozen migration source and its restore.
// Connection details come from a local file, never command-line URL arguments.
const fs=require('node:fs/promises'),path=require('node:path'),{Client}=require('pg');
const {connectionOptions}=require('../src/config/postgres-connection');
const identifier=name=>'"'+String(name).replace(/"/g,'""')+'"';
async function audit(client){
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 try{
  await client.query("SET LOCAL statement_timeout='60s'");
  await client.query("SET LOCAL TIME ZONE 'UTC'");
  await client.query("SET LOCAL DateStyle='ISO, YMD'");
  await client.query("SET LOCAL search_path=public,pg_catalog");
  const version=(await client.query("SELECT current_setting('server_version') version")).rows[0].version;
  const names=(await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(row=>row.tablename),tables={};
  for(const name of names){
   // Hash inside PostgreSQL so reconciliation doesn't transfer customer records
   // a second time. SHA-256 here checks restored-row equality, not access control.
   const result=await client.query(`SELECT COUNT(*)::text count,encode(sha256(convert_to(COALESCE(string_agg(digest,E'\\n' ORDER BY digest),''),'UTF8')),'hex') sha256 FROM (SELECT encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') digest FROM public.${identifier(name)} t) row_digests`);
   tables[name]=result.rows[0];
  }
  const columns=(await client.query("SELECT table_name,column_name,ordinal_position,data_type,udt_name,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position")).rows;
  const constraints=(await client.query("SELECT c.relname AS table_name,k.conname AS name,pg_get_constraintdef(k.oid) AS definition FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' ORDER BY c.relname,k.conname")).rows;
  const sequences=(await client.query("SELECT sequencename,start_value::text,increment_by::text,max_value::text,min_value::text,cache_size::text,cycle,last_value::text FROM pg_sequences WHERE schemaname='public' ORDER BY sequencename")).rows;
  await client.query('COMMIT');
  return {version,tables,columns,constraints,sequences};
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error;}
}
module.exports={audit};
if(require.main===module)(async()=>{
 const args=process.argv.slice(2);
 if(args.length!==4||args[0]!=='--connection-file'||args[2]!=='--output')throw Error('Usage: node api/scripts/database-migration-audit.cjs --connection-file PRIVATE_ENV_FILE --output PRIVATE_REPORT_FILE');
 const input=path.resolve(args[1]),output=path.resolve(args[3]);
 if(input===output)throw Error('Output must differ from the connection file.');
 const env=require('dotenv').parse(await fs.readFile(input));
 if(env.DATABASE_SSL_CA_FILE)env.DATABASE_SSL_CA_FILE=path.resolve(path.dirname(input),env.DATABASE_SSL_CA_FILE);
 let url;try{url=new URL(env.DATABASE_URL);}catch{throw Error('The private connection file needs DATABASE_URL.');}
 if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&env.DATABASE_SSL!=='true')throw Error('Remote migration audits require DATABASE_SSL=true.');
 const client=new Client({...connectionOptions(env),connectionTimeoutMillis:10000,query_timeout:65000,application_name:'diamond-migration-readonly-audit'});
 try{
  await client.connect();const value=await audit(client);
  await fs.writeFile(output,JSON.stringify({capturedAt:new Date().toISOString(),readOnly:true,...value},null,2),{flag:'wx',mode:0o600});
  console.log(JSON.stringify({readOnly:true,tableCount:Object.keys(value.tables).length,report:output}));
 }finally{await client.end().catch(()=>{});}
})().catch(error=>{console.error(error.code==='53000'?'Source database remains blocked by its quota; no migration or cutover performed.':error.message.startsWith('Usage:')?error.message:'Read-only migration audit failed. Verify access and the CA certificate; no cutover performed.');process.exitCode=1;});
