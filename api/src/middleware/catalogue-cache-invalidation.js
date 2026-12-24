const catalogue=require('../services/public-catalogue-cache');
// Invalidate after a successful committed mutation, including native and
// storefront admin routes and delivery/return stock changes. Do not invalidate
// on page counts, quotes, or anonymous order-request creation.
module.exports=function catalogueInvalidation(req,res,next){
 const path=req.path;
 if(!['GET','HEAD','OPTIONS'].includes(req.method)&&
  /^\/api\/(?:storefront\/admin|admin|products|categories|brands|checkout|orders|payments|returns)(?:\/|$)/.test(req.path)){
  const end=res.end;let handled=false;
  res.end=function(...args){
   if(handled||res.statusCode<200||res.statusCode>=300)return end.apply(this,args);
   handled=true;catalogue.invalidate();
   const publication=require('../services/storefront-publication');
   if(!publication.enabled()||!publication.affectsPublicCatalogue(path))return end.apply(this,args);
   // Business transactions are already committed. Wait for their public projection
   // before acknowledging the save; a publication failure never repeats a write.
   publication.publish().then(()=>{if(!res.headersSent&&!res.destroyed)res.setHeader('X-Storefront-Publication','published')},()=>{if(!res.headersSent&&!res.destroyed)res.setHeader('X-Storefront-Publication','pending');console.error('Storefront update pending; the saved operation was not repeated.');}).then(()=>{if(!res.destroyed&&!res.writableEnded)end.apply(res,args)}).catch(()=>{if(!res.destroyed)res.destroy()});
   return this;
  };
 }
 next();
};
