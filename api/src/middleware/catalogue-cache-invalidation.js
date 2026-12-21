const catalogue=require('../services/public-catalogue-cache');
// Invalidate after a successful committed mutation, including native and
// storefront admin routes and delivery/return stock changes. Do not invalidate
// on page counts, quotes, or anonymous order-request creation.
module.exports=function catalogueInvalidation(req,res,next){
 if(!['GET','HEAD','OPTIONS'].includes(req.method)&&
  /^\/api\/(?:storefront\/admin|admin|products|categories|brands|checkout|orders|payments|returns)(?:\/|$)/.test(req.path)){
  res.once('finish',()=>{if(res.statusCode>=200&&res.statusCode<300)catalogue.invalidate();});
 }
 next();
};
