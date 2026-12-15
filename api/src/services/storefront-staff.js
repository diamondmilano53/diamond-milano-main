const db=require('../db'),passwords=require('./passwords'),{fail}=require('../utils/http'),catalog=require('./storefront-catalogue');
const roles={
 SUPER_ADMIN:{label:'Evolix Admin',path:'evolix',tabs:['dashboard','orders','products','listing-count','categories','brands','customers','growth','discounts','content','banners','returns','markets','page-visits','analytics','images','online-store','integrations','translations','staff','audit','backup','settings','account']},
 ADMIN:{label:'Diamond Milano Admin',path:'diamond-milano',tabs:['dashboard','orders','products','listing-count','categories','brands','customers','growth','discounts','content','banners','returns','markets','page-visits','analytics','images','online-store','integrations','translations','staff','settings','account']},
 CATALOG_MANAGER:{label:'Catalogue staff',path:'catalogue-staff',tabs:['products','listing-count','categories','brands','images','account']},
 ORDER_MANAGER:{label:'Order staff',path:'order-staff',tabs:['orders','customers','returns','account']},
 CONTENT_MANAGER:{label:'Content staff',path:'content-staff',tabs:['content','banners','images','account']}
};
function account(user){const role=roles[user.role];if(!role)fail('Permission denied.',403);return {id:user.id,name:user.name,username:user.email.replace(/@owners\.diamond-milano\.local$/,''),role:user.role,roleLabel:role.label,tabs:[...role.tabs,...(role.tabs.includes('products')||role.tabs.includes('content')?['storefront-editor']:[])],dashboard:'/admin/'+role.path}}
function requireStoreOwner(user){if(!['ADMIN','SUPER_ADMIN'].includes(user.role))fail('Only an administrator can manage staff.',403)}
function username(value){const name=catalog.text(value||'',100,true).toLowerCase();if(!/^[a-z0-9_.@+-]+$/.test(name))fail('Use a valid username or email.');return name.includes('@')?name:name+'@owners.diamond-milano.local'}
async function list(actor){requireStoreOwner(actor);const rows=(await db.query('SELECT id,name,email,role,status,created_at FROM admin_users '+(actor.role==='SUPER_ADMIN'?'':"WHERE role IN ('CATALOG_MANAGER','ORDER_MANAGER','CONTENT_MANAGER')")+' ORDER BY id')).rows;return {users:rows.map(user=>({...account(user),status:user.status,created:user.created_at})),roles:Object.entries(roles).filter(([role])=>['CATALOG_MANAGER','ORDER_MANAGER','CONTENT_MANAGER'].includes(role)||(actor.role==='SUPER_ADMIN'&&role==='ADMIN')).map(([value,role])=>({value,label:role.label}))}}
async function save(body,actor){
 requireStoreOwner(actor);const role=body.role,status=body.status||'ACTIVE';if(!roles[role]||!['ACTIVE','INACTIVE'].includes(status))fail('Choose a valid role and account status.');
 const name=catalog.text(body.name||body.username||'',100,true),email=username(body.username);const id=body.id==null?null:Number(body.id);if(id!==null&&(!Number.isSafeInteger(id)||id<1))fail('Invalid staff account.');
 const password=body.password===undefined||body.password===''?null:passwords.validate(body.password);if(!id&&!password)fail('Set a password for the new account.');
 if(typeof body.currentPassword!=='string'||!body.currentPassword.trim())fail('Enter your own current password to confirm this staff change.',400);
 const hash=password?await passwords.hash(password):null,client=await db.pool.connect();
 try{
  await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(5091002)');
  const current=(await client.query('SELECT * FROM admin_users WHERE id=$1 FOR UPDATE',[actor.id])).rows[0];if(!current||current.status!=='ACTIVE')fail('Sign in again.',401);requireStoreOwner(current);
  if(!await passwords.verify(body.currentPassword,current.password_hash))fail('Your current password is incorrect.',403);
  if(role==='SUPER_ADMIN'||(role==='ADMIN'&&current.role!=='SUPER_ADMIN'))fail('Only Super Admin can grant administrator access.',403);
  const existing=id?(await client.query('SELECT * FROM admin_users WHERE id=$1 FOR UPDATE',[id])).rows[0]:null;if(id&&!existing)fail('Staff account not found.',404);
  if(existing?.id===current.id)fail('Use My account to change your password. Your own role and access remain protected.',409);
  if(existing&&(existing.role==='SUPER_ADMIN'||(existing.role==='ADMIN'&&current.role!=='SUPER_ADMIN')))fail('Only Super Admin can manage administrator accounts.',403);
  let user;if(existing)user=(await client.query('UPDATE admin_users SET name=$2,email=$3,role=$4,status=$5,password_hash=COALESCE($6,password_hash),token_version=token_version+1 WHERE id=$1 RETURNING id,name,email,role,status',[id,name,email,role,status,hash])).rows[0];
  else user=(await client.query('INSERT INTO admin_users(name,email,password_hash,role,status) VALUES($1,$2,$3,$4,$5) RETURNING id,name,email,role,status',[name,email,hash,role,status])).rows[0];
  await require('./commerce-settings').audit(current.id,existing?'staff.updated':'staff.created',user.id,{role,status},client);await client.query('COMMIT');return {...account(user),status:user.status};
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
async function activity(actor){if(actor.role!=='SUPER_ADMIN')fail('Only Evolix Admin can view the complete activity log.',403);return (await db.query('SELECT a.id,a.action,a.entity_id,a.created_at,u.name actor_name FROM admin_audit_log a LEFT JOIN admin_users u ON u.id=a.admin_id ORDER BY a.id DESC LIMIT 150')).rows}
module.exports={account,list,save,activity,roles};
