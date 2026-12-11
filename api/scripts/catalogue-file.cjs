const fs=require('node:fs'),path=require('node:path');
require('../src/config/env').validate();
const db=require('../src/db'),catalog=require('../src/services/storefront-catalogue');
const file=path.resolve(__dirname,'../../web/src/data/products.json'),mode=process.argv[2];
async function main(){
 const source=JSON.parse(fs.readFileSync(file,'utf8'));
 if(mode==='pull'){
  const current=await catalog.load(true);
  // Keep source file paths; uploaded image bytes are backed up with var/retail-media.
  for(const product of current.products)for(const variant of product.variants){if(Object.hasOwn(variant,'inventoryQuantity')){variant.stock=variant.inventoryQuantity;delete variant.inventoryQuantity}}
  const backup=file+'.bak';fs.copyFileSync(file,backup);
  fs.writeFileSync(file,JSON.stringify({...source,products:current.products},null,2)+'\n');
  console.log('Saved dashboard products to web/src/data/products.json; previous file kept as .bak.');
 }else if(mode==='push'){
  const images=await catalog.library();source.products.forEach(p=>catalog.validate(p,images));
  for(const product of source.products)await catalog.save(product);
  console.log('Applied '+source.products.length+' products. Existing colours and URLs remain stable; other database products are untouched.');
 }else throw Error('Choose pull (database → file) or push (file → database). Push replaces the listed products’ current settings.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>db.pool.end());
