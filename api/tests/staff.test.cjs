process.env.STOREFRONT_ENABLED='true';
const {test,before,after,mock}=require('node:test'),assert=require('node:assert/strict');
const {db,app,request,setup}=require('./fixture.cjs');
const origin='http://localhost:5173',secret='Isolated-test-password!';let superUser,owner,manager,sales,managerId;
const call=(session,method,path,body)=>request(app)[method]('/api/storefront/admin'+path).set('Origin',origin).set('Host','localhost:5173').set('Cookie',session.cookie).set('X-CSRF-Token',session.csrf).send(body);
async function login(username,password){const r=await request(app).post('/api/storefront/admin/login').set('Origin',origin).set('Host','localhost:5173').send({username,password});assert.equal(r.status,200,JSON.stringify(r.body));return {cookie:r.headers['set-cookie'][0].split(';')[0],csrf:r.body.csrf,account:r.body.account}}
before(async()=>{await setup();await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Diamond Milano Admin','store-owner@owners.diamond-milano.local',$1,'ADMIN')",[await require('../src/services/passwords').hash('Staff-only-password!')]);await require('../scripts/import-diamond.cjs').importCatalogue();superUser=await login('test-admin@example.invalid',secret)});
after(()=>db.pool.end());
test('Evolix Admin creates staff accounts with password confirmation and no password disclosure',async()=>{
 for(const [username,role] of [['catalog-manager','CATALOG_MANAGER'],['sales-agent','ORDER_MANAGER']]){
  const body={username,name:username,role,password:'Staff-only-password!',currentPassword:secret};
  assert.equal((await call(superUser,'post','/staff',{...body,currentPassword:'incorrect'})).status,403);
  const result=await call(superUser,'post','/staff',body);assert.equal(result.status,200,JSON.stringify(result.body));assert.ok(!JSON.stringify(result.body).includes('password'));if(role==='CATALOG_MANAGER')managerId=result.body.id;
 }
 owner=await login('store-owner','Staff-only-password!');manager=await login('catalog-manager','Staff-only-password!');sales=await login('sales-agent','Staff-only-password!');
 assert.equal(owner.account.dashboard,'/admin/diamond-milano');assert.equal(manager.account.dashboard,'/admin/catalogue-staff');assert.equal(sales.account.dashboard,'/admin/order-staff');assert.equal(superUser.account.dashboard,'/admin/evolix');
});
test('Owner cannot create elevated accounts or edit Super Admin',async()=>{
 const catalogTotals=(await call(manager,'get','/bootstrap')).body.totals;
 const salesTotals=(await call(sales,'get','/bootstrap')).body.totals;
 assert.deepEqual(Object.keys(catalogTotals).sort(),['products','variants']);
 assert.deepEqual(Object.keys(salesTotals),['orders']);
 const body={username:'not-a-super',name:'Escalation',role:'SUPER_ADMIN',password:'Staff-only-password!',currentPassword:'Staff-only-password!'};
 assert.equal((await call(owner,'post','/staff',body)).status,403);assert.equal((await call(superUser,'post','/staff',{...body,currentPassword:secret})).status,403);
 assert.equal((await call(owner,'post','/staff',{...body,id:superUser.account.id,username:superUser.account.username,role:'CATALOG_MANAGER'})).status,403);
 const list=await call(owner,'get','/staff');assert.equal(list.status,200);assert.ok(list.body.users.every(user=>['CATALOG_MANAGER','ORDER_MANAGER'].includes(user.role)));
});
test('Only Super Admin can create, reset or disable an administrator login',async()=>{
 const body={username:'new-store-admin',name:'New store administrator',role:'ADMIN',password:'New-admin-password!',currentPassword:secret};
 const options=await call(superUser,'get','/staff');assert.ok(options.body.roles.some(role=>role.value==='ADMIN'));
 assert.equal((await call(owner,'post','/staff',{...body,currentPassword:'Staff-only-password!'})).status,403);
 assert.equal((await call(superUser,'post','/staff',{...body,currentPassword:'incorrect'})).status,403);
 const created=await call(superUser,'post','/staff',body);assert.equal(created.status,200,JSON.stringify(created.body));assert.equal(created.body.role,'ADMIN');
 const session=await login(body.username,body.password);assert.equal((await call(session,'get','/bootstrap')).status,200);
 assert.equal((await call(owner,'post','/staff',{...body,id:created.body.id,role:'CATALOG_MANAGER',currentPassword:'Staff-only-password!'})).status,403);
 assert.equal((await call(superUser,'post','/staff',{...body,id:created.body.id,password:'Reset-admin-password!'})).status,200);
 assert.equal((await call(session,'get','/bootstrap')).status,401);
 const reset=await login(body.username,'Reset-admin-password!');
 assert.equal((await call(superUser,'post','/staff',{...body,id:created.body.id,password:'',status:'INACTIVE'})).status,200);
 assert.equal((await call(reset,'get','/bootstrap')).status,401);
 assert.ok(!(await call(owner,'get','/staff')).body.roles.some(role=>role.value==='ADMIN'));
});
test('Backup exports are restricted to Super Admin',async()=>{
 assert.ok(superUser.account.tabs.includes('backup'));assert.ok(!owner.account.tabs.includes('backup'));
 assert.equal((await call(owner,'get','/export')).status,403);
 assert.equal((await call(superUser,'get','/export')).status,200);
 assert.equal((await call(owner,'post','/backup',{currentPassword:'Staff-only-password!'})).status,403);
 assert.equal((await call(superUser,'post','/backup',{currentPassword:'incorrect'})).status,403);
 assert.equal((await call(superUser,'post','/backup',{currentPassword:secret})).status,503);
});
test('Confirmed Super Admin backup downloads are audited and temporary files are removed',async()=>{
 const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'diamond-backup-test-')),file=path.join(directory,'database.dump');await fs.writeFile(file,'PGDMP-test-archive');
 let calls=0,cleaned;const cleanupDone=new Promise(resolve=>cleaned=resolve);
 const stub=mock.method(require('../src/services/storefront-backup'),'create',async()=>{calls++;return {file,filename:'test-store.dump',cleanup:async()=>{await fs.unlink(file);await fs.rmdir(directory);cleaned()}}});
 try{
  const noCsrf=await request(app).post('/api/storefront/admin/backup').set('Origin',origin).set('Cookie',superUser.cookie).send({currentPassword:secret});assert.equal(noCsrf.status,403);assert.equal(calls,0);
  const response=await call(superUser,'post','/backup',{currentPassword:secret});assert.equal(response.status,200);assert.match(response.headers['content-disposition'],/test-store.dump/);assert.equal(response.body.toString(),'PGDMP-test-archive');
  await cleanupDone;assert.equal(calls,1);assert.ok((await call(superUser,'get','/audit')).body.entries.some(entry=>entry.action==='backup.created'));
 }finally{stub.mock.restore();await fs.unlink(file).catch(()=>{});await fs.rmdir(directory).catch(()=>{})}
});
test('Manager and Sales get distinct dashboards and server-enforced permissions',async()=>{
 const catalogue=await call(manager,'get','/bootstrap');assert.equal(catalogue.status,200);assert.equal(catalogue.body.products.length,28);assert.deepEqual(catalogue.body.account.tabs,['products','listing-count','categories','brands','images','account','storefront-editor']);
 assert.equal((await call(manager,'get','/orders')).status,403);assert.equal((await call(manager,'post','/settings',{})).status,403);assert.equal((await call(manager,'get','/staff')).status,403);
 const orders=await call(sales,'get','/bootstrap');assert.equal(orders.status,200);assert.equal(orders.body.products.length,0);assert.deepEqual(orders.body.account.tabs,['orders','customers','returns','account']);
 assert.equal((await call(sales,'get','/orders')).status,200);assert.equal((await call(sales,'get','/products')).status,403);assert.equal((await call(sales,'post','/products',{})).status,403);assert.equal((await call(sales,'delete','/orders/DM-000001')).status,403);assert.equal((await call(sales,'get','/export')).status,403);
});
test('Disabling an account revokes its sessions, while own Super Admin access stays protected',async()=>{
 assert.equal((await call(superUser,'post','/staff',{id:superUser.account.id,username:superUser.account.username,name:'Self',role:'ORDER_MANAGER',status:'INACTIVE',currentPassword:secret})).status,409);
 const result=await call(owner,'post','/staff',{id:managerId,username:'catalog-manager',name:'Catalog Manager',role:'CATALOG_MANAGER',status:'INACTIVE',currentPassword:'Staff-only-password!'});assert.equal(result.status,200,JSON.stringify(result.body));assert.equal((await call(manager,'get','/bootstrap')).status,401);
 assert.equal((await call(owner,'get','/audit')).status,403);const audit=await call(superUser,'get','/audit');assert.equal(audit.status,200);assert.ok(audit.body.entries.some(entry=>entry.action==='staff.updated'));assert.ok(!JSON.stringify(audit.body).includes('password_hash'));
});
test('Public production requests cannot bootstrap the first Super Admin',async()=>{
 const previous=process.env.NODE_ENV;process.env.NODE_ENV='production';try{
  const state=await request(app).get('/api/storefront/admin/state').set('Host','localhost:5173');assert.equal(state.body.localSetupAllowed,false);
  const result=await request(app).post('/api/storefront/admin/setup').set('Origin',origin).set('Host','localhost:5173').send({username:'public-attempt',password:'Never-create-this-account!'});assert.equal(result.status,403);
 }finally{process.env.NODE_ENV=previous}
});

test('staff and administrator passwords accept one character and reject whitespace-only resets',async()=>{
 const short=await call(owner,'post','/staff',{username:'short-password-staff',name:'Short password staff',role:'CATALOG_MANAGER',password:'6',currentPassword:'Staff-only-password!'});
 assert.equal(short.status,200,JSON.stringify(short.body));assert.equal((await login('short-password-staff','6')).account.roleLabel,'Catalogue staff');
 assert.equal((await call(owner,'post','/staff',{id:short.body.id,username:'short-password-staff',name:'Staff',role:'CATALOG_MANAGER',password:'   ',currentPassword:'Staff-only-password!'})).status,400);
 const changed=await call(owner,'post','/password',{username:'store-owner',current:'Staff-only-password!',password:'z'});assert.equal(changed.status,200,JSON.stringify(changed.body));
 assert.equal((await call(owner,'get','/bootstrap')).status,401);owner=await login('store-owner','z');assert.equal(owner.account.roleLabel,'Diamond Milano Admin');
});
