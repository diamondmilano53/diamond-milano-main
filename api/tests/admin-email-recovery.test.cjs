process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {db,app,request,setup}=require('./fixture.cjs');
const passwords=require('../src/services/passwords'),auth=require('../src/middleware/auth');
const {provision}=require('../scripts/provision-store-admins.cjs');
const origin='http://localhost:5173',loginEmail='evolixstudio@example.invalid';
const originalPassword='Isolated-test-password!',recoveredPassword='Isolated-recovery-password!',changedPassword='Isolated-followup-password!';
const headers=req=>req.set('Origin',origin).set('Host','localhost:5173');
const login=async(username,password)=>{
 const result=await headers(request(app).post('/api/storefront/auth/login')).send({username,password});
 assert.equal(result.status,200,JSON.stringify(result.body));
 return {cookie:result.headers['set-cookie'].find(value=>value.startsWith('dm_retail_owner=')).split(';')[0],csrf:result.body.csrf,account:result.body.account};
};
const admin=(session,method,path,body)=>headers(request(app)[method]('/api/storefront/admin'+path)).set('Cookie',session.cookie).set('X-CSRF-Token',session.csrf).send(body);
let superId,originalSuperSession,ownerSession,originalOwner,recoveredSession,checkoutCustomer;
before(async()=>{
 await setup();
 const superUser=(await db.query("UPDATE admin_users SET email='evolix@owners.diamond-milano.local' WHERE email='test-admin@example.invalid' RETURNING *")).rows[0];
 superId=superUser.id;
 originalOwner=(await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Isolated store owner','diamondmilano@owners.diamond-milano.local',$1,'ADMIN') RETURNING *",[await passwords.hash('Isolated-owner-password!')])).rows[0];
 checkoutCustomer=(await db.query("INSERT INTO customers(name,email,password_hash,checkout_account) VALUES('Isolated checkout buyer',NULL,$1,true) RETURNING *",[await passwords.hash('Isolated-checkout-password!')])).rows[0];
 originalSuperSession=await login('evolix',originalPassword);
 ownerSession=await login('diamondmilano','Isolated-owner-password!');
});
after(()=>db.pool.end());

test('same-ID email and password recovery reaches the existing Super Admin dashboard through both login APIs',async()=>{
 const updated=(await db.query('UPDATE admin_users SET email=$2,password_hash=$3,token_version=token_version+1 WHERE id=$1 RETURNING *',[superId,loginEmail,await passwords.hash(recoveredPassword)])).rows[0];
 assert.equal(updated.id,superId);assert.equal(updated.role,'SUPER_ADMIN');assert.equal(updated.status,'ACTIVE');assert.equal(updated.token_version,1);
 recoveredSession=await login(' EVOLIXSTUDIO@EXAMPLE.INVALID ',recoveredPassword);
 assert.equal(recoveredSession.account.id,superId);assert.equal(recoveredSession.account.role,'SUPER_ADMIN');assert.equal(recoveredSession.account.dashboard,'/admin/evolix');
 const native=await headers(request(app).post('/api/admin/auth/login')).send({email:loginEmail,password:recoveredPassword});
 assert.equal(native.status,200);assert.equal(native.body.admin.id,superId);assert.equal(native.body.admin.role,'SUPER_ADMIN');
 assert.equal((await headers(request(app).post('/api/storefront/auth/login')).send({username:'evolix',password:recoveredPassword})).status,401);
});

test('recovery revokes the old Super Admin session while leaving the store owner unchanged',async()=>{
 assert.equal((await admin(originalSuperSession,'get','/bootstrap')).status,401);
 const state=await admin(recoveredSession,'get','/state');assert.equal(state.status,200);assert.equal(state.body.authenticated,true);assert.equal(state.body.account.id,superId);
 const owner=await admin(ownerSession,'get','/state');assert.equal(owner.status,200);assert.equal(owner.body.authenticated,true);assert.equal(owner.body.account.id,originalOwner.id);
 assert.deepEqual((await db.query('SELECT * FROM admin_users WHERE id=$1',[originalOwner.id])).rows[0],originalOwner);
});

test('the renamed administrator email is reserved against customer registration and checkout-account conversion',async()=>{
 const count=(await db.query('SELECT COUNT(*)::int n FROM customers')).rows[0].n;
 const registration=await headers(request(app).post('/api/auth/register')).send({name:'Isolated customer',email:loginEmail,password:'Isolated-customer-password!'});
 assert.equal(registration.status,409);
 const conversion=await headers(request(app).post('/api/account/sign-in')).set('Authorization','Bearer '+auth.issue(checkoutCustomer,'customer')).send({email:loginEmail,password:'Isolated-customer-password!'});
 assert.equal(conversion.status,409);
 assert.equal((await db.query('SELECT COUNT(*)::int n FROM customers')).rows[0].n,count);
 const customer=(await db.query('SELECT email,checkout_account FROM customers WHERE id=$1',[checkoutCustomer.id])).rows[0];
 assert.equal(customer.email,null);assert.equal(customer.checkout_account,true);
});

test('My account accepts the renamed email for a further password change and revokes its prior session',async()=>{
 const changed=await admin(recoveredSession,'post','/password',{username:loginEmail,current:recoveredPassword,password:changedPassword});
 assert.equal(changed.status,200,JSON.stringify(changed.body));
 assert.equal((await admin(recoveredSession,'get','/bootstrap')).status,401);
 recoveredSession=await login(loginEmail,changedPassword);
 assert.equal(recoveredSession.account.id,superId);assert.equal(recoveredSession.account.dashboard,'/admin/evolix');
 assert.equal((await admin(ownerSession,'get','/state')).body.authenticated,true);
});

test('configured redeployment preserves the recovered ID, new hash, role, owner and revocation version',async()=>{
 const original=(await db.query('SELECT * FROM admin_users ORDER BY id')).rows;
 assert.equal(await provision(db,null,{},loginEmail),0);
 assert.deepEqual((await db.query('SELECT * FROM admin_users ORDER BY id')).rows,original);
 const user=original.find(row=>row.id===superId);
 assert.equal(user.email,loginEmail);assert.equal(user.role,'SUPER_ADMIN');assert.equal(user.token_version,2);
 assert.ok(await passwords.verify(changedPassword,user.password_hash));
});
