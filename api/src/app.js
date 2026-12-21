require('./config/env').validate();const express=require('express'),app=express(),db=require('./db'),auth=require('./middleware/auth'),{fail}=require('./utils/http');
app.disable('x-powered-by');app.set('trust proxy',Number(process.env.TRUST_PROXY||0));app.use(require('./middleware/requestId'),require('helmet')(),require('compression')());const cors=require('./config/cors');app.use(cors.cors,cors.guard,require('./middleware/rate-limit')(300,60000));app.use(express.json({limit:'6mb',verify:(req,res,b)=>{req.rawBody=b}}));
app.use(require('./middleware/catalogue-cache-invalidation'));
app.use('/api',(req,res,next)=>{if(req.body!==undefined&&(typeof req.body!=='object'||Array.isArray(req.body)||req.body===null))return next(Object.assign(Error('JSON object required'),{status:400}));req.body=req.body||{};if(!['GET','HEAD'].includes(req.method))res.set('Cache-Control','no-store');next()});
if(process.env.STOREFRONT_ENABLED==='true'){app.use('/api/storefront',require('./routes/storefront').router);app.use(require('./routes/storefront-static'));}
app.get('/api/health',async(req,res)=>{await db.query('SELECT 1');res.json({ok:true,service:'ecommerce-backend',database:'connected'})});
app.use('/api',require('./routes/auth').router);
app.use('/api/products',require('./routes/products'));app.use('/api/categories',require('./routes/categories'));app.use('/api/brands',require('./routes/brands'));
app.get('/api/search',async(req,res)=>res.json(await require('./services/catalog').listProducts({...req.query,search:req.query.q||req.query.search})));
app.get('/api/settings',async(req,res)=>{const s=require('./services/commerce-settings'),data={};for(const key of ['general','delivery','tax','contact','social','checkout','accounts','payments'])data[key]=await s.getSettings(key);res.json(data)});
app.use('/api/account',auth.customer,(req,res,next)=>{res.set('Cache-Control','private,no-store');next()},require('./routes/account'));
app.use('/api/checkout',auth.optionalCustomer,require('./routes/checkout'));
app.post('/api/cart/quote',auth.optionalCustomer,async(req,res)=>res.json(await require('./services/commerce-quote').quote(req.body.items,undefined,String(req.body.area||''),{code:req.body.discount_code,customer_key:require('./services/discounts').customerKey(req.customer?.id)})));
app.get('/api/recommendations',auth.optionalCustomer,async(req,res)=>res.json({products:await require('./services/catalog').recommendations(String(req.query.ids||'').split(',').filter(Boolean),req.customer?.id,8)}));
app.get('/api/orders/:number',require('./middleware/rate-limit')(30,60000),auth.optionalCustomer,async(req,res)=>{res.set('Cache-Control','private,no-store');res.json(await require('./services/order-view').view(await require('./services/order-access').ownedOrder(req)))});
app.use('/api',(req,res,next)=>req.path.startsWith('/orders/')?auth.optionalCustomer(req,res,next):next(),require('./routes/return-evidence'));app.use('/api/payments',auth.optionalCustomer,require('./routes/payments'));
app.use('/api/admin',auth.admin,auth.permissions,(req,res,next)=>{res.set('Cache-Control','private,no-store');next()},require('./routes/admin'),require('./routes/catalog-admin'),require('./routes/discounts-admin'),require('./routes/variants-admin'),require('./routes/product-fields'),require('./routes/returns-admin'),require('./routes/returns-cash-admin'));
app.use((req,res,next)=>next(Object.assign(Error('Route not found'),{status:404})));app.use(require('./middleware/errorHandler'));module.exports=app;
