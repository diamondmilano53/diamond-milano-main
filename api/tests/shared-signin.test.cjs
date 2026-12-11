process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {db,app,request,setup}=require('./fixture.cjs');
const origin='http://localhost:5173';let customerCookie,customerId;
const login=body=>request(app).post('/api/storefront/auth/login').set('Origin',origin).send(body);
before(setup);after(()=>db.pool.end());
test('signup creates a customer before requesting personal details, even if an admin role is supplied',async()=>{
 const r=await request(app).post('/api/auth/register').send({email:'new-customer@example.invalid',password:'x',role:'SUPER_ADMIN'});
 assert.equal(r.status,201,JSON.stringify(r.body));assert.equal(r.body.customer.profile_completed,false);assert.equal(r.body.customer.name,'');
 customerCookie=r.headers['set-cookie'].find(s=>s.startsWith('ecommerce_customer=')).split(';')[0];customerId=r.body.customer.id;
 assert.equal((await db.query('SELECT COUNT(*)::int n FROM admin_users')).rows[0].n,1);
 const s=await request(app).get('/api/storefront/auth/session').set('Cookie',customerCookie);assert.equal(s.body.kind,'customer');
});
test('nonblank passwords work for shared login; blank input and ambiguous admin identities are rejected',async()=>{
 assert.equal((await login({email:'new-customer@example.invalid',password:'x'})).body.kind,'customer');
 for(const value of ['', '   ', '\t\n']){
  assert.equal((await request(app).post('/api/auth/register').send({email:'blank@example.invalid',password:value})).status,400);
 }
 assert.equal((await request(app).post('/api/auth/register').send({email:'test-admin@example.invalid',password:'x'})).status,409);
 assert.equal((await login({email:'new-customer@example.invalid',password:'wrong'})).status,401);
});
test('profile onboarding atomically stores validated customer details and a private delivery address',async()=>{
 const body={name:'Customer Name',phone:'+96599999999',address:{country:'Kuwait',region:'Kuwait City',area:'Salmiya',street:'Street 1',building:'10'}};
 assert.equal((await request(app).put('/api/account/profile').set('Cookie',customerCookie).set('Origin',origin).send({...body,phone:'123'})).status,400);
 assert.equal((await db.query('SELECT profile_completed FROM customers WHERE id=$1',[customerId])).rows[0].profile_completed,false);
 const save=()=>request(app).put('/api/account/profile').set('Cookie',customerCookie).set('Origin',origin).send(body);
 const r=await save();assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.customer.profile_completed,true);assert.equal(r.body.address.customer_id,customerId);
 await save();assert.equal((await db.query('SELECT COUNT(*)::int n FROM customer_addresses WHERE customer_id=$1',[customerId])).rows[0].n,1);
 const me=await request(app).get('/api/account/me').set('Cookie',customerCookie);assert.equal(me.body.address.street,'Street 1');assert.equal(me.body.customer.name,'Customer Name');
 const other=await request(app).post('/api/auth/register').send({email:'other@example.invalid',password:'z'});
 const own=await request(app).get('/api/account/me').set('Authorization','Bearer '+other.body.token);assert.equal(own.body.address,null);
});
test('the same sign-in endpoint routes admins and clears customer identity without exposing hashes',async()=>{
 const r=await login({username:'test-admin@example.invalid',password:'Isolated-test-password!'});
 assert.equal(r.status,200);assert.equal(r.body.kind,'admin');assert.equal(r.body.account.dashboard,'/admin/evolix');assert.equal(r.body.account.roleLabel,'Evolix Admin');
 assert.ok(r.headers['set-cookie'].some(s=>s.startsWith('ecommerce_customer=;')));assert.ok(!JSON.stringify(r.body).includes('password_hash'));
 const cookie=r.headers['set-cookie'].find(s=>s.startsWith('dm_retail_owner=')).split(';')[0];
 const s=await request(app).get('/api/storefront/auth/session').set('Cookie',cookie);assert.equal(s.body.kind,'admin');
 assert.equal((await request(app).get('/api/storefront/admin/bootstrap').set('Cookie',customerCookie)).status,401);
});
