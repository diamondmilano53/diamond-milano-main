const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{fail}=require('../utils/http');

async function create(){
 if(!/^postgres(?:ql)?:\/\//.test(process.env.DATABASE_URL||''))fail('Database backups require the PostgreSQL server.',503);
 const url=new URL(process.env.DATABASE_URL),directory=await fs.mkdtemp(path.join(os.tmpdir(),'diamond-backup-')),file=path.join(directory,'database.dump'),caFile=path.join(directory,'ca.pem');
 const cleanup=async()=>{for(const target of [file,caFile])await fs.unlink(target).catch(error=>{if(error.code!=='ENOENT')throw error});await fs.rmdir(directory)};
 try{
  const ca=require('../config/postgres-connection').certificate();
  if(ca)await fs.writeFile(caFile,ca,{mode:0o600});
  const executable=process.env.PG_DUMP_PATH||(process.platform==='win32'?path.join(process.env.ProgramFiles||'C:\\Program Files','PostgreSQL','18','bin','pg_dump.exe'):'pg_dump');
  await new Promise((resolve,reject)=>require('node:child_process').execFile(executable,['--no-password','--format=custom','--no-owner','--no-acl','--file',file],{
   windowsHide:true,timeout:120000,maxBuffer:1024*1024,
   env:{...process.env,PGHOST:url.hostname,PGPORT:url.port||'5432',PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGCONNECT_TIMEOUT:'10',PGSSLMODE:process.env.DATABASE_SSL==='true'?'verify-full':'disable',...(ca?{PGSSLROOTCERT:caFile}:{})}
  },error=>error?reject(error):resolve()));
  await fs.chmod(file,0o600);
  return {file,filename:'diamond-milano-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dump',cleanup};
 }catch(error){await cleanup();fail('Database backup could not be created. Check the server pg_dump installation and database connection.',503)}
}
module.exports={create};
