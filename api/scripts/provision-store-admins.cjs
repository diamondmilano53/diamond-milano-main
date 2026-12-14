const crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
async function provision(db,accessFile,initialPasswords,evolixLoginEmail){
 let configuredEmail;
 if(evolixLoginEmail!==undefined){
  if(typeof evolixLoginEmail!=='string')throw Error('EVOLIX_ADMIN_LOGIN_EMAIL must be a valid email address.');
  configuredEmail=evolixLoginEmail.trim().toLowerCase();
  if(configuredEmail.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail))throw Error('EVOLIX_ADMIN_LOGIN_EMAIL must be a valid email address.');
 }
 const passwords=require('../src/services/passwords'),client=await db.pool.connect(),created=[];
 try{
  await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(5091002)');
  for(const [name,username,role] of [['Evolix Admin','evolix','SUPER_ADMIN'],['Diamond Milano Admin','diamondmilano','ADMIN']]){
   const canonicalEmail=username+'@owners.diamond-milano.local',email=role==='SUPER_ADMIN'&&configuredEmail?configuredEmail:canonicalEmail;
   const identities=role==='SUPER_ADMIN'?[...new Set([canonicalEmail,email])]:[email];
   const matches=(await client.query('SELECT id,email,role FROM admin_users WHERE email=ANY($1::text[]) ORDER BY id FOR UPDATE',[identities])).rows;
   if(matches.length>1)throw Error('Conflicting main administrator identities require review before provisioning.');
   const existing=matches[0];
   if(existing){if(existing.role!==role)throw Error('An administrator identity has conflicting access.');continue}
   if((await client.query('SELECT 1 FROM admin_users WHERE role=$1',[role])).rows.length)throw Error('An existing main administrator needs review before provisioning.');
   const password=initialPasswords ? passwords.validate(initialPasswords[username]) : crypto.randomBytes(18).toString('base64url');
   await client.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',[name,email,await passwords.hash(password),role]);
   created.push({name,username:role==='SUPER_ADMIN'&&configuredEmail?configuredEmail:username,password});
  }
  if(created.length&&!initialPasswords){
   await fs.mkdir(path.dirname(accessFile),{recursive:true});
   await fs.writeFile(accessFile,'Diamond Milano — private initial access\nSign in: /account\nChange each password in My account after signing in.\n\n'+created.map(u=>u.name+'\nUsername: '+u.username+'\nPassword: '+u.password).join('\n\n')+'\n',{flag:'wx',mode:0o600});
  }
  await client.query('COMMIT');return created.length;
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
if(require.main===module){require('../src/config/env').validate({databaseOnly:true});const db=require('../src/db');provision(db,path.resolve(__dirname,'../../var/admin-access.txt'),undefined,process.env.EVOLIX_ADMIN_LOGIN_EMAIL||undefined).then(count=>console.log(count?'Two main administrator accounts are ready. Initial credentials saved privately to var/admin-access.txt.':'Main administrator accounts already exist; passwords unchanged.')).catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>db.pool.end());}
module.exports={provision};
