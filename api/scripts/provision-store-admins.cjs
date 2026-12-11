const crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
async function provision(db,accessFile,initialPasswords){
 const passwords=require('../src/services/passwords'),client=await db.pool.connect(),created=[];
 try{
  await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(5091002)');
  for(const [name,username,role] of [['Evolix Admin','evolix','SUPER_ADMIN'],['Diamond Milano Admin','diamondmilano','ADMIN']]){
   const email=username+'@owners.diamond-milano.local',existing=(await client.query('SELECT id,role FROM admin_users WHERE email=$1',[email])).rows[0];
   if(existing){if(existing.role!==role)throw Error('An administrator identity has conflicting access.');continue}
   if((await client.query('SELECT 1 FROM admin_users WHERE role=$1',[role])).rows.length)throw Error('An existing main administrator needs review before provisioning.');
   const password=initialPasswords ? passwords.validate(initialPasswords[username]) : crypto.randomBytes(18).toString('base64url');
   await client.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',[name,email,await passwords.hash(password),role]);
   created.push({name,username,password});
  }
  if(created.length&&!initialPasswords){
   await fs.mkdir(path.dirname(accessFile),{recursive:true});
   await fs.writeFile(accessFile,'Diamond Milano — private initial access\nSign in: /account\nChange each password in My account after signing in.\n\n'+created.map(u=>u.name+'\nUsername: '+u.username+'\nPassword: '+u.password).join('\n\n')+'\n',{flag:'wx',mode:0o600});
  }
  await client.query('COMMIT');return created.length;
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
if(require.main===module){require('../src/config/env').validate({databaseOnly:true});const db=require('../src/db');provision(db,path.resolve(__dirname,'../../var/admin-access.txt')).then(count=>console.log(count?'Two main administrator accounts are ready. Initial credentials saved privately to var/admin-access.txt.':'Main administrator accounts already exist; passwords unchanged.')).catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>db.pool.end());}
module.exports={provision};
