const router=require('express').Router(),staff=require('../services/storefront-staff'),service=require('../services/admin-translation');
router.post('/translate-arabic',(req,res,next)=>staff.account(req.admin).tabs.some(tab=>['products','content','categories'].includes(tab))?next():next(Object.assign(Error('Product editing permission is required.'),{status:403})),require('../middleware/rate-limit')(30,60000),async(req,res)=>{res.set('Cache-Control','private,no-store');res.json(await service.translate(req.body));});
module.exports=router;
