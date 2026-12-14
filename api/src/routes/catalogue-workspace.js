const router=require('express').Router(),service=require('../services/catalogue-workspace');
const access=tab=>(req,res,next)=>require('../services/storefront-staff').account(req.admin).tabs.includes(tab)?next():next(Object.assign(Error('Permission denied.'),{status:403}));
router.get('/',access('products'),async(req,res)=>res.json(await service.snapshot()));
router.patch('/models/:id/skus/:variant',access('products'),async(req,res)=>res.json(await service.updateSku(req.params.id,req.params.variant,req.body,req.admin.id)));
router.patch('/models/:id',access('products'),async(req,res)=>res.json(await service.updateModel(req.params.id,req.body,req.admin.id)));
router.get('/assets',access('images'),async(req,res)=>{
 const data=await service.assets(),query=String(req.query.search||'').trim().toLowerCase().slice(0,160),type=String(req.query.type||'all'),usage=String(req.query.usage||'all'),folder=String(req.query.folder||''),limit=Number(req.query.limit||36),offset=Number(req.query.offset||0);
 if(!Number.isInteger(limit)||limit<1||limit>72||!Number.isInteger(offset)||offset<0||offset>100000)return res.status(400).json({error:'Invalid asset pagination.'});
 const rows=data.assets.filter(asset=>(!query||[asset.key,asset.sourceName,asset.workspace.alias,...(asset.workspace.tags||[]),...asset.usage.flatMap(u=>[u.model,u.sku,u.role])].join(' ').toLowerCase().includes(query))&&(type==='all'||asset.workspace.assetType===type||asset.usage.some(u=>u.kind===type))&&(usage==='all'||(usage==='used'?asset.usage.length>0:asset.usage.length===0))&&(!folder||asset.workspace.folder===folder));
 res.json({...data,assets:rows.slice(offset,offset+limit),total:rows.length,totalAssets:data.assets.length,folders:[...new Set(data.assets.map(asset=>asset.workspace.folder).filter(Boolean))].sort(),offset,limit});
});
router.patch('/assets/:key',access('images'),async(req,res)=>res.json(await service.updateAsset(req.params.key,req.body,req.admin.id)));
router.get('/assets/:key/original',access('images'),async(req,res)=>{const file=await require('../services/media').originalForLibrary(req.params.key,req.admin.id);res.set({'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}).attachment(file.filename).type(file.contentType).send(file.buffer)});
module.exports=router;
