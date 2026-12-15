const express=require('express'),router=express.Router(),crypto=require('node:crypto'),passwords=require('../services/passwords'),fs=require('node:fs/promises'),path=require('node:path'),db=require('../db'),auth=require('../middleware/auth'),catalog=require('../services/storefront-catalogue'),{fail}=require('../utils/http'),limit=require('../middleware/rate-limit');
const session=require('../services/storefront-session'),cookieName=session.name,cookieOptions=session.options,token=session.token,csrf=session.csrf;
function allowedOrigin(req){return String(process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).includes(req.headers.origin)}
function writeOrigin(req,res,next){if(!['GET','HEAD'].includes(req.method)&&!allowedOrigin(req))return next(Object.assign(Error('Use the store website to submit this request.'),{status:403}));next()}
function owner(req,res,next){const value=token(req);if(value)req.headers.authorization='Bearer '+value;auth.admin(req,res,error=>{if(error)return next(error);if(!['GET','HEAD'].includes(req.method)){const expected=Buffer.from(csrf(value)),supplied=Buffer.from(req.get('X-CSRF-Token')||'');if(expected.length!==supplied.length||!crypto.timingSafeEqual(expected,supplied))return next(Object.assign(Error('Refresh the dashboard and try again.'),{status:403}))}next()})}
const local=req=>process.env.NODE_ENV!=='production'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&['127.0.0.1','localhost','[::1]'].includes(req.hostname);
function identity(value){const name=catalog.text(value||'',254,true).toLowerCase();if(name.includes('@'))return require('./auth').email(name);if(name.length>100||!/^[a-z0-9_.+-]+$/.test(name))fail('Use your username or email address.');return name+'@owners.diamond-milano.local'}
const password=value=>require('./auth').password(value);
async function settings(){const contact=await require('../services/commerce-settings').getSettings('contact');return {brand:'Diamond Milano',country:'Kuwait',currency:'KWD',phone:contact.phone,phoneDisplay:contact.phone,whatsapp:(!contact.whatsapp||contact.whatsapp.replace(/\D/g,'')==='96595536453')?require('../../../web/src/data/store-identity.json').orderWhatsApp:contact.whatsapp,whatsappDisplay:(!contact.whatsapp||contact.whatsapp.replace(/\D/g,'')==='96595536453')?require('../../../web/src/data/store-identity.json').orderWhatsApp:contact.whatsapp,content:await require('../services/commerce-settings').getSettings('storefront_content'),analyticsEnabled:(await require('../services/commerce-settings').getSettings('storefront_analytics')).enabled===true,whatsappAlternates:contact.alternate?[{number:contact.alternate,display:contact.alternate}]:[]}}
router.use(writeOrigin);router.use((req,res,next)=>{res.set('Cache-Control','no-store');next()});
router.get('/catalogue',async(req,res)=>res.json({...await catalog.load(),settings:await settings()}));
router.get('/catalogue.js',async(req,res)=>{const catalogue=await catalog.load(),editorial={};for(const p of catalogue.products)if(p.modelImage)editorial['model-'+p.id]=catalogue.images[p.modelImage];res.type('application/javascript').send('Object.assign(window.dmAssets,'+JSON.stringify({catalogue,store:await settings(),backend:true})+');Object.assign(window.dmAssets.editorial,'+JSON.stringify(editorial)+');')});
router.get('/admin/state',async(req,res)=>{const needsSetup=!(await db.query('SELECT 1 FROM admin_users LIMIT 1')).rows.length;const value=token(req);if(!value)return res.json({authenticated:false,needsSetup,localSetupAllowed:local(req),csrf:''});req.headers.authorization='Bearer '+value;auth.admin(req,res,error=>res.json({authenticated:!error,needsSetup,localSetupAllowed:local(req),csrf:error?'':csrf(value),account:error?null:require('../services/storefront-staff').account(req.admin)}))});
router.post('/admin/setup',limit(5,900000),async(req,res)=>{if(!local(req))fail('Create the first Super Admin locally before publishing, or use the server create-admin command.',403);const email=identity(req.body.username),hash=await passwords.hash(password(req.body.password)),client=await db.pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(5091001)');if((await client.query('SELECT 1 FROM admin_users LIMIT 1')).rows.length)fail('An owner account already exists.',409);await client.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,'SUPER_ADMIN')",[catalog.text(req.body.username,100,true),email,hash]);await client.query('COMMIT');res.status(201).json({success:true})}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}});
async function sharedLogin(req,res,adminOnly=false){
 const input=identity(req.body.username||req.body.email);
 const adminUser=(await db.query("SELECT * FROM admin_users WHERE email=$1 AND status='ACTIVE'",[input])).rows[0];
 const customer=!adminOnly&&!adminUser?(await db.query("SELECT * FROM customers WHERE email=$1 AND status='ACTIVE'",[input])).rows[0]:null;
 const user=adminUser||customer;if(!await passwords.verify(req.body.password,user?.password_hash))fail('The username or password is incorrect.',401);
 if(adminUser){const result=session.signIn(res,user);require('./auth').clearCustomer(res);return res.json({...result,kind:'admin'})}
 session.clear(res);require('./auth').cookie(res,auth.issue(user,'customer'));
 return res.json({kind:'customer',customer:{id:user.id,name:user.name,email:user.email,phone:user.phone,profile_completed:user.profile_completed}});
}
router.post('/auth/login',limit(10,900000),(req,res)=>sharedLogin(req,res));
router.post('/admin/login',limit(10,900000),(req,res)=>sharedLogin(req,res,true));
router.get('/auth/session',async(req,res)=>{
 const value=token(req);if(value){req.headers.authorization='Bearer '+value;return auth.admin(req,res,error=>res.json(error?{kind:null}:{kind:'admin',account:require('../services/storefront-staff').account(req.admin)}))}
 auth.optionalCustomer(req,res,async error=>{if(error)require('./auth').clearCustomer(res,false);try{const customer=req.customer||await require('../services/checkout-profile').restore(req,res);res.json(customer?{kind:'customer',customer}:{kind:null})}catch(e){res.status(503).json({error:'Your account is unavailable. Please try again.'})}});
});
router.post('/orders',limit(30,3600000),auth.optionalCustomer,async(req,res)=>{
 const token=req.body.saveDetails===true?require('../services/checkout-profile').key(req,res):null;
 const order=await require('../services/whatsapp-orders').create(req.body,req.customer?.id||null,token);
 if(token&&!req.customer){const user=(await db.query('SELECT c.* FROM customers c JOIN orders o ON o.customer_id=c.id WHERE o.order_number=$1 AND c.checkout_key=$2',[order.id,token])).rows[0];if(user)require('./auth').cookie(res,auth.issue(user,'customer'))}
 res.status(201).json(order);
 void require('../services/order-push').kick();
});
router.post('/visits',limit(60,60000),async(req,res)=>{
 if((await require('../services/commerce-settings').getSettings('storefront_analytics')).enabled!==true)return res.sendStatus(204);
 if(req.get('DNT')==='1'||req.get('Sec-GPC')==='1')return res.sendStatus(204);
 const {sessionId,path:pagePath}=req.body;if(typeof sessionId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(sessionId)||typeof pagePath!=='string'||!/^\/(?:|collection|cart|checkout|account|wishlist|compare|our-story|contact|delivery|returns|warranty|privacy|terms|gallery|shopping-in-kuwait|magazine(?:\/[a-z0-9-]+)?|(?:ar\/)?watches\/[a-z0-9-]+)$/.test(pagePath))fail('Invalid page count.');
 await db.query('INSERT INTO storefront_visits(session_id,path) VALUES($1,$2)',[sessionId,pagePath]);await db.query("DELETE FROM storefront_visits WHERE created_at<NOW()-INTERVAL '90 days'");res.sendStatus(204);
});
router.post('/newsletter',limit(10,3600000),async(req,res)=>{const email=require('./auth').email(req.body.email);if(req.body.consent!==true)fail('Please agree to receive collection news.');await db.query('INSERT INTO storefront_subscribers(email) VALUES($1) ON CONFLICT(email) DO NOTHING',[email]);res.json({success:true})});
const admin=express.Router();admin.use(owner);admin.post('/logout',async(req,res)=>{await db.query('UPDATE admin_users SET token_version=token_version+1 WHERE id=$1',[req.admin.id]);res.clearCookie(cookieName,cookieOptions()).json({success:true})});admin.post('/password',async(req,res)=>{const user=(await db.query('SELECT * FROM admin_users WHERE id=$1',[req.admin.id])).rows[0];if(identity(req.body.username)!==user.email||!await passwords.verify(req.body.current,user.password_hash))fail('Current credentials are incorrect.',401);await db.query('UPDATE admin_users SET password_hash=$2,token_version=token_version+1 WHERE id=$1',[user.id,await passwords.hash(password(req.body.password))]);res.clearCookie(cookieName,cookieOptions()).json({success:true})});
admin.get('/bootstrap',async(req,res)=>{
 const account=require('../services/storefront-staff').account(req.admin);
 const canCatalog=account.tabs.includes('products');
 const totals={};
 if(canCatalog)Object.assign(totals,(await db.query("SELECT (SELECT COUNT(*) FROM products WHERE deleted_at IS NULL)::int products,(SELECT COUNT(*) FROM product_variants)::int variants")).rows[0]);
 if(account.tabs.includes('orders'))totals.orders=(await db.query("SELECT COUNT(*)::int count FROM orders WHERE customer_details_deleted_at IS NULL")).rows[0].count;
 res.json({...canCatalog?await catalog.load(true):{products:[],images:{},details:{}},settings:await settings(),account,totals});
});
admin.use('/control',require('./storefront-control'));admin.use('/native',auth.permissions,require('./admin'),require('./catalog-admin'),require('./discounts-admin'),require('./variants-admin'),require('./product-fields'),require('./returns-admin'),require('./returns-cash-admin'));admin.use(auth.permissions);
admin.get('/products',async(req,res)=>res.json({...await catalog.load(true),settings:await settings()}));admin.post('/products',async(req,res)=>res.json(await catalog.save(req.body,req.admin.id)));
admin.post('/media',express.raw({type:['image/jpeg','image/png','image/webp'],limit:'4mb'}),async(req,res)=>{if(!Buffer.isBuffer(req.body))fail('Use a JPEG, PNG or WebP image.',415);const type=req.get('Content-Type'),meta={sourceName:catalog.text(String(req.query.filename||'Uploaded watch'),180)};res.status(201).json(await require('../services/media').uploadLibrary('data:'+type+';base64,'+req.body.toString('base64'),'product',req.admin.id,meta))});
admin.post('/settings',async(req,res)=>{const clean=value=>{const v=catalog.text(value||'',32);if(!/^\+?[0-9 ()-]{8,32}$/.test(v)||v.replace(/\D/g,'').length<8||v.replace(/\D/g,'').length>15)fail('Enter a valid contact number.');return v};const contact={phone:clean(req.body.phone),whatsapp:clean(req.body.whatsapp),alternate:req.body.alternate?clean(req.body.alternate):''};await require('../services/commerce-settings').setSettings('contact',contact);await require('../services/commerce-settings').audit(req.admin.id,'storefront.contacts.update','store');res.json(await settings())});
admin.get('/orders/:number/invoice',async(req,res)=>{res.set('Content-Security-Policy',"default-src 'none'; img-src 'self' https: data:; style-src 'self'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'").type('html').send(await require('../services/order-invoice').render(req.params.number))});admin.get('/orders',async(req,res)=>res.json({orders:await require('../services/whatsapp-orders').list()}));admin.post('/orders/:number',async(req,res)=>res.json(await require('../services/whatsapp-orders').update(req.params.number,req.body,req.admin.id)));admin.delete('/orders/:number',async(req,res)=>{if(!['ADMIN','SUPER_ADMIN'].includes(req.admin.role))fail('Only an owner can delete customer details.',403);return res.json(await require('../services/whatsapp-orders').redact(req.params.number,req.admin.id))});
admin.get('/staff',async(req,res)=>res.json(await require('../services/storefront-staff').list(req.admin)));admin.post('/staff',limit(30,900000),async(req,res)=>res.json(await require('../services/storefront-staff').save(req.body,req.admin)));admin.get('/audit',async(req,res)=>res.json({entries:await require('../services/storefront-staff').activity(req.admin)}));
admin.get('/subscribers',async(req,res)=>res.attachment('newsletter-subscribers.json').json((await db.query('SELECT email,created_at FROM storefront_subscribers ORDER BY created_at DESC')).rows));
admin.post('/backup',limit(5,900000),async(req,res,next)=>{
 if(req.admin.role!=='SUPER_ADMIN')fail('Only Super Admin can download backups.',403);
 const current=(await db.query('SELECT password_hash FROM admin_users WHERE id=$1',[req.admin.id])).rows[0];
 if(!await passwords.verify(req.body.currentPassword,current?.password_hash))fail('Your current password is incorrect.',403);
 const backup=await require('../services/storefront-backup').create();
 try{await require('../services/commerce-settings').audit(req.admin.id,'backup.created','database')}catch(error){await backup.cleanup();throw error}
 res.download(backup.file,backup.filename,error=>{backup.cleanup().catch(()=>{});if(error&&!res.headersSent)next(error)});
});
admin.get('/export',async(req,res)=>{if(req.admin.role!=='SUPER_ADMIN')fail('Only Super Admin can download backups.',403);res.attachment('diamond-milano-catalogue-and-requests.json').json({...await catalog.load(true),settings:await settings(),orders:await require('../services/whatsapp-orders').list()})});router.use('/admin',admin);
router.use((error,req,res,next)=>{if(res.headersSent)return next(error);const status=error.status||(['23505','23503'].includes(error.code)?409:500);res.status(status).json({error:status>=500?'The request could not be completed.':error.code?'Check duplicate references and required fields.':error.message})});
module.exports={router,settings};
