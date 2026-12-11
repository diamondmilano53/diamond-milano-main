const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const digest=sql=>crypto.createHash('sha256').update(sql).digest('hex');
async function migrate(db,status=false){
 await db.query('CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY,sha256 TEXT NOT NULL,applied_at TIMESTAMPTZ DEFAULT NOW())');
 const directory=path.resolve(__dirname,'../src/db/migrations'),files=fs.readdirSync(directory).filter(f=>f.endsWith('.sql')).sort(),result=[];
 for(const name of files){
  const raw=fs.readFileSync(path.join(directory,name),'utf8'),sql=raw.replace(/\r\n/g,'\n'),hash=digest(sql),prior=(await db.query('SELECT sha256 FROM schema_migrations WHERE name=$1',[name])).rows[0];
  if(prior&&prior.sha256!==hash){
   // Accept only an identical SQL body with legacy Windows line endings.
   if(![digest(raw),digest(sql.replace(/\n/g,'\r\n'))].includes(prior.sha256))throw Error('Applied migration checksum changed: '+name);
   if(!status)await db.query('UPDATE schema_migrations SET sha256=$2 WHERE name=$1',[name,hash]);
  }
  if(!prior&&!status){const client=await db.pool.connect();try{await client.query('BEGIN');if(client.exec)await client.exec(sql);else await client.query(sql);await client.query('INSERT INTO schema_migrations(name,sha256) VALUES($1,$2)',[name,hash]);await client.query('COMMIT')}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}}
  result.push({name,state:prior||!status?'applied':'pending'});
 }
 return result;
}
module.exports={migrate};
if(require.main===module){require('../src/config/env').validate({databaseOnly:true});const db=require('../src/db');migrate(db,process.argv.includes('--status')).then(r=>console.log(r)).catch(()=>{console.error('Migration failed. Verify the dedicated database and migration checksums.');process.exitCode=1}).finally(()=>db.pool.end())}
