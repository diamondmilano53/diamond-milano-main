const router=require('express').Router(),db=require('../db'),passwords=require('../services/passwords'),auth=require('../middleware/auth'),limit=require('../middleware/rate-limit'),{fail}=require('../services/commerce-quote');
const email=v=>{const e=String(v||'').trim().toLowerCase();if(e.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))fail('Valid email required');return e};
const password=passwords.validate;
const cookieOptions=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:process.env.COOKIE_SAME_SITE||'lax',maxAge:30*86400000,path:'/api'});
const cookie=(res,t)=>res.cookie('ecommerce_customer',t,cookieOptions());
const clearCustomer=(res,all=true)=>{if(all)require('../services/checkout-profile').clear(res);res.clearCookie('ecommerce_customer',cookieOptions())};
router.post('/auth/register',limit(8,600000),async(req,res)=>{
 const settings=await require('../services/commerce-settings').getSettings('accounts');if(settings.registration_enabled===false)fail('Registration unavailable',403);
 const name=String(req.body.name||'').trim();if(name.length>150)fail('Name is too long');
 const input=email(req.body.email);if((await db.query('SELECT 1 FROM admin_users WHERE email=$1',[input])).rows.length||input.endsWith('@owners.diamond-milano.local'))fail('This email cannot be used. Choose a different email.',409);
 const hash=await passwords.hash(password(req.body.password));
 const user=(await db.query('INSERT INTO customers(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email,phone,profile_completed,token_version',[name,input,hash])).rows[0];
 const token=auth.issue(user,'customer');cookie(res,token);require('../services/storefront-session').clear(res);res.status(201).json({customer:{id:user.id,name:user.name,email:user.email,phone:user.phone,profile_completed:user.profile_completed},token});
});
for(const kind of ['customer','admin'])router.post(kind==='admin'?'/admin/auth/login':'/auth/login',limit(10,600000),async(req,res)=>{
 const input=email(req.body.email);const user=(await db.query(`SELECT * FROM ${kind==='admin'?'admin_users':'customers'} WHERE email=$1 AND status='ACTIVE'`,[input])).rows[0];
 if(!await passwords.verify(req.body.password,user?.password_hash))fail('Invalid credentials',401);
 const token=auth.issue(user,kind);if(kind==='customer'){cookie(res,token);require('../services/storefront-session').clear(res)}
 res.json({token,[kind]:{id:user.id,name:user.name,email:user.email,...(kind==='admin'?{role:user.role}:{phone:user.phone,profile_completed:user.profile_completed})}});
});
router.get('/admin/auth/me',auth.admin,(req,res)=>res.json({admin:req.admin}));
router.post('/admin/auth/logout',auth.admin,async(req,res)=>{await db.query('UPDATE admin_users SET token_version=token_version+1 WHERE id=$1',[req.admin.id]);res.json({success:true});});
router.post('/auth/logout',auth.customer,async(req,res)=>{await db.query('UPDATE customers SET token_version=token_version+1,checkout_key=NULL,checkout_expires_at=NULL WHERE id=$1',[req.customer.id]);clearCustomer(res);res.json({success:true});});
module.exports={router,email,password,cookie,clearCustomer};
