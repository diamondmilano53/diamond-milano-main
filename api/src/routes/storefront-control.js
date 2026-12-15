const router=require('express').Router(),db=require('../db'),{fail,page}=require('../utils/http'),settings=require('../services/commerce-settings');
const {listingInventory,totals}=require('../services/storefront-inventory');
const tabs=req=>require('../services/storefront-staff').account(req.admin).tabs;
const access=tab=>(req,res,next)=>tabs(req).includes(tab)?next():next(Object.assign(Error('Permission denied.'),{status:403}));
router.use(require('./admin-reporting'));
router.use(require('./admin-translation'));
router.use(require('./admin-order-push'));
router.use(require('./admin-operations'));
router.use('/catalogue-workspace',require('./catalogue-workspace'));
router.get('/overview',access('dashboard'),async(req,res)=>{
 const products=totals(await listingInventory());
 const orders=(await db.query("SELECT COUNT(*)::int total,COUNT(*) FILTER(WHERE whatsapp_status IN ('awaiting-whatsapp','awaiting-payment'))::int pending,COALESCE(SUM(COALESCE(quoted_total,CASE WHEN NOT pricing_pending THEN total_amount END)) FILTER(WHERE status<>'CANCELLED'),0) value FROM orders WHERE customer_details_deleted_at IS NULL")).rows[0];
 res.json({products,orders,payment:'WHATSAPP'});
});
router.get('/listings',access('listing-count'),async(req,res)=>res.json(await listingInventory(db,true)));
router.get('/buyers',access('customers'),async(req,res)=>{
 const search='%'+String(req.query.search||'').trim().slice(0,150)+'%';
 const rows=(await db.query(`WITH contacts AS (
 SELECT 'order' kind,COALESCE('account:'||o.customer_id,'guest-order:'||o.id) identity,COALESCE(o.customer_name,'') name,COALESCE(o.customer_phone,'') phone,COALESCE(o.customer_email,'') email,o.whatsapp_details address,o.created_at occurred,o.order_number reference FROM orders o WHERE o.customer_details_deleted_at IS NULL
 UNION ALL SELECT 'account','account:'||c.id,c.name,c.phone,c.email,COALESCE((SELECT to_jsonb(a) FROM customer_addresses a WHERE a.customer_id=c.id ORDER BY a.is_default DESC,a.id DESC LIMIT 1),'{}'::jsonb),c.created_at,NULL FROM customers c
 ), grouped AS (
 SELECT identity,(array_agg(name ORDER BY (kind='account') DESC,occurred DESC) FILTER(WHERE name<>''))[1] name,(array_agg(phone ORDER BY (kind='account') DESC,occurred DESC) FILTER(WHERE phone<>''))[1] phone,(array_agg(email ORDER BY (kind='account') DESC,occurred DESC) FILTER(WHERE email<>''))[1] email,(array_agg(address ORDER BY (kind='account') DESC,occurred DESC) FILTER(WHERE address IS NOT NULL AND address<>'{}'::jsonb))[1] address,COUNT(*) FILTER(WHERE kind='order')::int order_count,MAX(occurred) last_activity,MIN(occurred) created_at FROM contacts GROUP BY identity)
 SELECT *,COUNT(*) OVER()::int total FROM grouped WHERE COALESCE(name,'') ILIKE $1 OR COALESCE(phone,'') ILIKE $1 OR COALESCE(email,'') ILIKE $1 ORDER BY last_activity DESC LIMIT $2 OFFSET $3`,[search,...page(req.query)])).rows;
 res.json({buyers:rows,total:rows[0]?.total||0});
});
router.get('/content',access('content'),async(req,res)=>res.json(await settings.getSettings('storefront_content')));
router.put('/content',access('content'),async(req,res)=>{
 const result={},catalog=require('../services/storefront-catalogue'),library=await catalog.library();
 for(const key of ['heroImage','bannerImage']){const value=req.body[key]||'';if(typeof value!=='string'||value&&!library[value])fail('Choose an image from your image library.');result[key]=value}
 for(const key of ['heroTitle','heroAccent','heroCopy','storyCopy']){const value=req.body[key]||['',''];if(!Array.isArray(value)||value.length!==2||value.some(v=>typeof v!=='string'||v.length>1000))fail('Use valid English and Arabic text.');result[key]=value.map(v=>v.trim())}
 await settings.setSettings('storefront_content',result);await settings.audit(req.admin.id,'storefront.content.update','home');res.json(result);
});
router.get('/traffic',access('page-visits'),async(req,res)=>res.json({enabled:(await settings.getSettings('storefront_analytics')).enabled===true,summary:(await db.query("SELECT COUNT(*)::int views,COUNT(DISTINCT session_id)::int visitors FROM storefront_visits WHERE created_at>=NOW()-INTERVAL '30 days'")).rows[0],pages:(await db.query("SELECT path,COUNT(*)::int views,COUNT(DISTINCT session_id)::int visitors FROM storefront_visits WHERE created_at>=NOW()-INTERVAL '30 days' GROUP BY path ORDER BY views DESC LIMIT 100")).rows}));
router.put('/traffic',access('page-visits'),async(req,res)=>{if(typeof req.body.enabled!=='boolean')fail('Choose whether page counts are enabled.');await settings.setSettings('storefront_analytics',{enabled:req.body.enabled});await settings.audit(req.admin.id,'storefront.analytics.update','store',{enabled:req.body.enabled});res.json({enabled:req.body.enabled})});
module.exports=router;
