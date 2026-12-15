const router=require('express').Router(),service=require('../services/storefront-editor');
router.get('/storefront-editor',async(req,res)=>{res.set({'Cache-Control':'private,no-store,max-age=0','X-Robots-Tag':'noindex,nofollow','Vary':'Cookie'});res.json(await service.snapshot(req.admin));});
module.exports=router;
