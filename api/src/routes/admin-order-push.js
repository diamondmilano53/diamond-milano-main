const router=require('express').Router(),service=require('../services/order-push'),limit=require('../middleware/rate-limit');
router.use('/order-alerts',(_req,res,next)=>{res.set('Cache-Control','private,no-store');next();});
router.get('/order-alerts',async(req,res)=>res.json(await service.devices(req.admin)));
router.post('/order-alerts/devices',limit(12,60000),async(req,res)=>res.status(201).json(await service.enroll(req.admin,req.body)));
router.delete('/order-alerts/devices/:id',async(req,res)=>res.json(await service.revoke(req.admin,req.params.id)));
router.post('/order-alerts/test',limit(3,60000),async(req,res)=>res.json(await service.test(req.admin,req.body.deviceId)));
module.exports=router;
