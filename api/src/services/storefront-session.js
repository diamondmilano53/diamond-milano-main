const crypto=require('node:crypto'),auth=require('../middleware/auth');
const name='dm_retail_owner';
const options=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/storefront',maxAge:8*3600000});
const token=req=>String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'';
const csrf=value=>crypto.createHmac('sha256',process.env.ADMIN_JWT_SECRET).update(value).digest('hex');
const clear=res=>res.clearCookie(name,options());
function signIn(res,user){const value=auth.issue(user,'admin');res.cookie(name,value,options());return {success:true,csrf:csrf(value),account:require('./storefront-staff').account(user)};}
module.exports={name,options,token,csrf,clear,signIn};
