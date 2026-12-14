const router=require('express').Router(),{fail}=require('../utils/http'),reporting=require('../services/admin-reporting'),settings=require('../services/commerce-settings');
function financial(req,res,next){
 const account=require('../services/storefront-staff').account(req.admin);
 if(!['ADMIN','SUPER_ADMIN'].includes(req.admin.role)||!account.tabs.includes('analytics'))return next(Object.assign(Error('Financial reports require administrator access.'),{status:403}));
 res.set('Cache-Control','private,no-store');next();
}
router.get('/workspace-summary',async(req,res)=>{res.set('Cache-Control','private,no-store');res.json(await reporting.workspaceSummary(req.admin))});
router.get('/order-history/:number',async(req,res)=>{res.set('Cache-Control','private,no-store');res.json(await reporting.orderHistory(req.params.number,req.admin))});
router.get('/reporting',financial,async(req,res)=>res.json(await reporting.reporting(req.query)));
router.get('/reporting.csv',financial,async(req,res)=>{
 const kind=req.query.report||'series';if(!['series','products','traffic'].includes(kind))fail('Choose a supported report export.');
 const report=await reporting.reporting(req.query),body=reporting.csv(report,kind);
 await settings.audit(req.admin.id,'report.export',kind,{range:report.range.start,end:report.range.end,timezone:report.range.timezone,currency:'KWD',rows:kind==='series'?report.series.length:kind==='products'?report.products.length:report.traffic.days.filter(row=>row.date>=report.range.startDate&&row.date<=report.range.endDate).length});
 res.set('X-Content-Type-Options','nosniff').attachment('diamond-milano-'+kind+'-'+report.range.startDate+'.csv').type('text/csv; charset=utf-8').send(body);
});
module.exports=router;
