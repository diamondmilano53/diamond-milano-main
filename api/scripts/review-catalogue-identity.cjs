// Explicit, reversible data repair. Never called by startup or deployment.
const audiences=require('../../config/catalogue-audience-roster.json').rows;
const brands=require('../../config/catalogue-brand-evidence.json').rows;
const genderBySku=new Map(audiences.map(r=>[r.sku,r.gender]));
const unisexBySku=new Map(audiences.map(r=>[r.sku,r.alsoUnisex===true]));
const brandBySku=new Map(brands.map(r=>[r.sku,r.brand]));
const marker='catalogue_identity_review_v1';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function plan(connection){
 const rows=(await connection.query(`SELECT v.id,v.sku,v.presentation FROM product_variants v
 JOIN products p ON p.id=v.product_id JOIN storefront_products s ON s.product_id=p.id
 WHERE p.deleted_at IS NULL ORDER BY v.id`)).rows;
 return rows.flatMap(row=>{
  if(!genderBySku.has(row.sku))return [];
  const before=row.presentation||{},after={...before};
  // An explicit finish choice is a manual edit. Never overwrite it with a seed.
  if(!Object.hasOwn(before,'gender'))after.gender=genderBySku.get(row.sku);
  if(!Object.hasOwn(before,'alsoUnisex')&&after.gender!=='unisex'&&unisexBySku.get(row.sku))after.alsoUnisex=true;
  if(!Object.hasOwn(before,'brand'))after.brand=brandBySku.get(row.sku)??null;
  return equal(before,after)?[]:[{id:row.id,sku:row.sku,before,after}];
 });
}
async function repair(connection,{apply=false,rollback=false}={}){
 const client=await connection.pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[marker]);
  const saved=(await client.query('SELECT value FROM store_settings WHERE key=$1',[marker])).rows[0]?.value;
  if(rollback){
   if(!saved){await client.query('ROLLBACK');return {rolledBack:false,reason:'No applied repair'};}
   for(const row of saved.variants){
    const current=(await client.query('SELECT presentation FROM product_variants WHERE id=$1 FOR UPDATE',[row.id])).rows[0]?.presentation;
    if(!current)throw Error('Variant disappeared: '+row.sku);
    const reverted={...current};
    for(const key of ['gender','brand','alsoUnisex'])if(!Object.hasOwn(row.before,key)&&Object.hasOwn(row.after,key)){
     if(!equal(current[key],row.after[key]))throw Error('Later manual '+key+' edit on '+row.sku+'; rollback stopped without writing.');
     delete reverted[key];
    }
    await client.query('UPDATE product_variants SET presentation=$2 WHERE id=$1',[row.id,reverted]);
   }
   for(const row of saved.products){
    const current=(await client.query('SELECT name_en,brand_id FROM products WHERE id=$1 FOR UPDATE',[row.id])).rows[0];
    if(current.name_en!==row.after.name_en||current.brand_id!==row.after.brand_id)throw Error('Later product identity edit; rollback stopped.');
    await client.query('UPDATE products SET name_en=$2,brand_id=$3 WHERE id=$1',[row.id,row.before.name_en,row.before.brand_id]);
   }
   await client.query('DELETE FROM store_settings WHERE key=$1',[marker]);
   await client.query('COMMIT');return {rolledBack:true,variants:saved.variants.length};
  }
  const patches=await plan(client);
  const products=(await client.query(`SELECT p.id,p.sku,p.name_en,p.brand_id FROM products p JOIN storefront_products s ON s.product_id=p.id WHERE p.deleted_at IS NULL ORDER BY p.id`)).rows;
  const productPatches=[];
  for(const p of products){
   const variants=(await client.query("SELECT sku,presentation FROM product_variants WHERE product_id=$1 AND status='ACTIVE' ORDER BY id",[p.id])).rows;
   const identities=[...new Set(variants.map(v=>Object.hasOwn(v.presentation||{},'brand')?v.presentation.brand:brandBySku.get(v.sku)))];
   const brand=identities.length===1?identities[0]:null;
   const name=p.sku==='DM-001'&&/^GMT[- ]Master II$/i.test(p.name_en)?'Time Me Sport Watch':p.name_en;
   // Existing native brand assignments are manual records and remain intact.
   if(name!==p.name_en||p.brand_id==null&&brand)productPatches.push({id:p.id,sku:p.sku,before:{name_en:p.name_en,brand_id:p.brand_id},brand,name});
  }
  if(!apply){await client.query('ROLLBACK');return {dryRun:true,variants:patches,products:productPatches,alreadyApplied:Boolean(saved)};}
  if(saved){await client.query('ROLLBACK');return {applied:false,alreadyApplied:true};}
  for(const row of patches){const result=await client.query('UPDATE product_variants SET presentation=$2 WHERE id=$1 AND presentation=$3::jsonb RETURNING id',[row.id,row.after,row.before]);if(!result.rows.length)throw Error('Concurrent edit: '+row.sku);}
  for(const row of productPatches){
   let brandId=row.before.brand_id;
   if(brandId==null&&row.brand)brandId=(await client.query('INSERT INTO brands(name,slug) VALUES($1,$2) ON CONFLICT(slug) DO UPDATE SET slug=EXCLUDED.slug RETURNING id',[row.brand==='time-me'?'Time Me':'Diamond Milano',row.brand])).rows[0].id;
   row.after={name_en:row.name,brand_id:brandId};
   await client.query('UPDATE products SET name_en=$2,brand_id=$3 WHERE id=$1',[row.id,row.name,brandId]);
  }
  await client.query('INSERT INTO store_settings(key,value) VALUES($1,$2)',[marker,{variants:patches,products:productPatches}]);
  await client.query('COMMIT');return {applied:true,variants:patches.length,products:productPatches.length};
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
module.exports={repair,plan,marker};
if(require.main===module){
 const fs=require('node:fs'),args=process.argv.slice(2),path=args[args.indexOf('--database-url-file')+1];
 if(!args.includes('--database-url-file')||!path)throw Error('Provide an explicit --database-url-file. Default mode is read-only dry run.');
 const url=fs.readFileSync(path,'utf8').trim(),remote=!url.startsWith('pglite:')&&!['localhost','127.0.0.1','::1'].includes(new URL(url).hostname);
 if(remote&&(args.includes('--apply')||args.includes('--rollback')))throw Error('This prepared repair only writes to a local database. Review before any production migration.');
 Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:url});
 const db=require('../src/db');
 repair(db,{apply:args.includes('--apply'),rollback:args.includes('--rollback')}).then(result=>console.log(JSON.stringify(result,null,2))).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end());
}
