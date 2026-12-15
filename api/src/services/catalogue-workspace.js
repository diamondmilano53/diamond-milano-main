const db=require('../db'),catalog=require('./storefront-catalogue'),{fail,id}=require('../utils/http');
const revisionSql="to_char(updated_at AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"')";
function expected(value){if(typeof value!=='string'||!Number.isFinite(Date.parse(value)))fail('Reload the record before saving.',409);return value}
function revision(row,value){if(row.updated_revision!==expected(value))fail('This record changed after you opened it. Reload and review your changes.',409)}
const quantity=value=>{if(value!==null&&(!Number.isSafeInteger(value)||value<0||value>1000000))fail('Stock must be a whole quantity or unknown.');return value};
const reason=value=>catalog.text(value,300,true);
async function model(client,productId){const row=(await client.query('SELECT p.id,s.store_key FROM products p LEFT JOIN storefront_products s ON s.product_id=p.id WHERE p.id=$1 AND p.deleted_at IS NULL',[id(productId)])).rows[0];if(!row)fail('Watch not found.',404);await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['storefront:'+(row.store_key||'product-'+row.id)]);return (await client.query('SELECT *, '+revisionSql+' updated_revision FROM products WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[row.id])).rows[0]}
async function transaction(fn){const client=await db.pool.connect();try{await client.query('BEGIN');const result=await fn(client);await client.query('COMMIT');return result}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}}
async function snapshot(){
 return transaction(async client=>{
 await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY');
 const value=await catalog.load(true,client),products=(await client.query('SELECT id,'+revisionSql+' updated_revision,low_stock_threshold FROM products WHERE deleted_at IS NULL')).rows,variants=(await client.query('SELECT id,product_id,'+revisionSql+' updated_revision,sku,status,inventory_quantity FROM product_variants')).rows;
 const revisions=Object.fromEntries(products.map(p=>[p.id,{updatedAt:p.updated_revision,lowStockThreshold:p.low_stock_threshold,variants:Object.fromEntries(variants.filter(v=>v.product_id===p.id).map(v=>[v.sku,{id:v.id,updatedAt:v.updated_revision,quantity:v.inventory_quantity,status:v.status}]))}]));
 return {...value,revisions,snapshotAt:new Date().toISOString()};
 });
}
async function updateSku(productId,variantId,body,actor){
 return transaction(async client=>{
  const p=await model(client,productId);revision(p,body.expectedProductUpdatedAt);
  if(p.status==='ARCHIVED')fail('Restore this archived model before editing a colour.',409);
  const v=(await client.query('SELECT *, '+revisionSql+' updated_revision FROM product_variants WHERE id=$1 AND product_id=$2 FOR UPDATE',[id(variantId),p.id])).rows[0];if(!v)fail('Colour SKU not found.',404);revision(v,body.expectedVariantUpdatedAt);
  // Delivery currently changes physical stock without changing updated_at.
  // Guard that observed value too, so a count opened before delivery cannot replace its deduction.
  if(quantity(body.expectedQuantity)!==v.inventory_quantity)fail('Physical stock changed after you opened this colour. Reload before saving.',409);
  if(body.sku!==v.sku)fail('The colour reference changed. Reload before saving.',409);
  if(v.status==='ARCHIVED')fail('Archived colours must be reviewed in the full editor.',409);
  const note=reason(body.reason),nextQuantity=quantity(body.quantity),nextPrice=catalog.price(body.price);
  if(typeof body.active!=='boolean')fail('Choose the colour listing status.');
  await client.query('UPDATE product_variants SET inventory_quantity=$2,stock_status=$3,selling_price=$4,price_on_request=$5,status=$6,updated_at=clock_timestamp() WHERE id=$1',[v.id,nextQuantity,nextQuantity===0?'OUT_OF_STOCK':'IN_STOCK',nextPrice,nextPrice===null,body.active?'ACTIVE':'DRAFT']);
  const priced=(await client.query('SELECT MIN(selling_price) price FROM product_variants WHERE product_id=$1 AND price_on_request IS NOT TRUE',[p.id])).rows[0].price;
  await client.query('UPDATE products SET selling_price=$2,price_on_request=$3,updated_at=clock_timestamp() WHERE id=$1',[p.id,priced??'0.000',priced===null]);
  await require('./commerce-settings').audit(actor,'catalogue.sku.quick-edit',v.id,{sku:v.sku,reason:note,before:{quantity:v.inventory_quantity,price:v.price_on_request?null:v.selling_price,status:v.status},after:{quantity:nextQuantity,price:nextPrice,status:body.active?'ACTIVE':'DRAFT'}},client);
  return {success:true,sku:v.sku};
 });
}
async function updateModel(productId,body,actor){
 return transaction(async client=>{
  const p=await model(client,productId);revision(p,body.expectedUpdatedAt);const note=reason(body.reason);
  if(body.archived!==undefined){
   if(typeof body.archived!=='boolean'||body.published!==undefined||body.stockStatus!==undefined)fail('Archive is a separate visibility action.');
   if(!body.archived&&p.status!=='ARCHIVED')fail('This model is not archived.',409);
   await client.query('UPDATE products SET status=$2,updated_at=clock_timestamp() WHERE id=$1',[p.id,body.archived?'ARCHIVED':'INACTIVE']);
   await require('./commerce-settings').audit(actor,body.archived?'catalogue.model.archived':'catalogue.model.restored',p.id,{reason:note,previousStatus:p.status,status:body.archived?'ARCHIVED':'INACTIVE'},client);return {success:true};
  }
  if(p.status==='ARCHIVED')fail('Restore this model as unlisted before editing its visibility.',409);
  if(body.published!==undefined&&typeof body.published!=='boolean')fail('Choose a valid model listing status.');
  if(body.stockStatus!==undefined&&!['IN_STOCK','OUT_OF_STOCK'].includes(body.stockStatus))fail('Choose a valid model availability.');
  if(body.published===undefined&&body.stockStatus===undefined)fail('Choose a change to apply.');
  await client.query('UPDATE products SET status=$2,stock_status=$3,updated_at=clock_timestamp() WHERE id=$1',[p.id,body.published===undefined?p.status:body.published?'ACTIVE':'INACTIVE',body.stockStatus??p.stock_status]);
  await require('./commerce-settings').audit(actor,'catalogue.model.visibility',p.id,{reason:note,published:body.published,stockStatus:body.stockStatus},client);
  return {success:true};
 });
}
async function assets(){
 const data=await catalog.load(true),entries=Object.entries(data.images),byUrl=new Map(),usage=Object.fromEntries(entries.map(([key])=>[key,[]]));
 for(const [key,image] of entries){if(!byUrl.has(image.url))byUrl.set(image.url,[]);byUrl.get(image.url).push(key)}
 const add=(key,record)=>{if(!data.images[key])return;for(const alias of byUrl.get(data.images[key].url)||[key])if(!usage[alias].some(row=>JSON.stringify(row)===JSON.stringify(record)))usage[alias].push(record)};
 const addUrl=(url,record)=>{for(const key of byUrl.get(url)||[])add(key,record)};
 for(const p of data.products){
  const editorial=p.modelImage||'model-'+p.id;if(data.images[editorial])add(editorial,{kind:'editorial',modelId:p.id,model:p.name,role:'Model / editorial image'});
  for(const v of p.variants){const base={modelId:p.id,model:p.name,sku:v.sku,variantId:v.nativeId,active:v.active!==false};for(const [index,key] of (v.images||[]).entries())add(key,{...base,kind:'gallery',role:'Gallery '+(index+1)});if(v.wristImage)add(v.wristImage,{...base,kind:'wrist',role:'Wrist image'});for(const role of ['dialImage','braceletImage','backImage','bannerImage','detailImage'])if(v.aplus?.[role])add(v.aplus[role],{...base,kind:'aplus',role:'A+ '+role})}
 }
 const home=await require('./commerce-settings').getSettings('storefront_content');for(const role of ['heroImage','bannerImage'])if(home[role])add(home[role],{kind:'storefront',role:'Home '+role});
 for(const kind of ['categories','brands'])for(const row of (await db.query('SELECT id,name_en,image_url FROM '+kind+' WHERE image_url IS NOT NULL')).rows)addUrl(row.image_url,{kind,role:kind+' image',label:row.name_en,id:row.id});
 for(const row of (await db.query('SELECT product_id,cloudinary_url FROM product_images')).rows)addUrl(row.cloudinary_url,{kind:'native-gallery',role:'Native product gallery',nativeProductId:row.product_id});
 for(const row of (await db.query('SELECT product_id,image_url,sku FROM product_variants WHERE image_url IS NOT NULL')).rows)addUrl(row.image_url,{kind:'native-variant',role:'Native colour image',nativeProductId:row.product_id,sku:row.sku});
 for(const row of (await db.query('SELECT image_at_purchase,COUNT(*)::int count FROM order_items WHERE image_at_purchase IS NOT NULL GROUP BY image_at_purchase')).rows)addUrl(row.image_at_purchase,{kind:'order-snapshot',role:'Historical order images',count:row.count});
 const persisted=new Set((await db.query('SELECT key FROM storefront_media')).rows.map(r=>r.key));
 return {snapshotAt:new Date().toISOString(),originals:require('./media').originalCapabilities(),coverage:'Catalogue galleries, model and A+ references, wrist images, home settings, native product images, categories, brands and historical order image URLs. No deletion safety is inferred from this index.',assets:entries.map(([key,image])=>({key,...image,originalAvailable:image.originalAvailable===true,workspace:{...image.adminWorkspace,assetType:image.adminWorkspace?.assetType||(image.kind==='styling'?'ai-styling':'unclassified')},editable:persisted.has(key),usage:usage[key]}))};
}
function metadata(body){
 const data={alias:catalog.text(body.alias||'',160),folder:catalog.text(body.folder||'',100),assetType:body.assetType||'unclassified',tags:[],alt:body.alt||{}};
 if(!['unclassified','product','editorial','ai-styling','document'].includes(data.assetType))fail('Choose a valid asset type.');
 if(!Array.isArray(body.tags)||body.tags.length>20)fail('Use up to 20 asset tags.');data.tags=[...new Set(body.tags.map(tag=>catalog.text(tag,40,true)))];
 if(!data.alt||typeof data.alt!=='object'||Array.isArray(data.alt)||Object.keys(data.alt).length>20)fail('Check the asset context labels.');
 data.alt=Object.fromEntries(Object.entries(data.alt).map(([context,value])=>{if(!/^(library|home-(?:hero|banner)|sku-[a-zA-Z0-9_-]+)$/.test(context))fail('Use a supported asset context.');return [context,catalog.pair(value,500)]}));
 return data;
}
async function updateAsset(key,body,actor){
 const value=metadata(body);if(typeof body.expectedRevision!=='string')fail('Reload the asset before saving.',409);
 return transaction(async client=>{
  const row=(await client.query('SELECT key,metadata FROM storefront_media WHERE key=$1 FOR UPDATE',[catalog.text(key,150,true)])).rows[0];if(!row)fail('This legacy asset is read-only until it is indexed in the storefront library.',409);
  if((row.metadata.adminWorkspace?.revision||'original')!==body.expectedRevision)fail('The asset labels changed. Reload before saving.',409);
  const result={...value,revision:require('node:crypto').randomUUID(),updatedAt:new Date().toISOString()};
  await client.query("UPDATE storefront_media SET metadata=jsonb_set(metadata,'{adminWorkspace}',$2::jsonb) WHERE key=$1",[key,JSON.stringify(result)]);
  await require('./commerce-settings').audit(actor,'catalogue.asset.metadata',key,{fields:['alias','folder','assetType','tags','alt']},client);
  return result;
 });
}
module.exports={snapshot,updateSku,updateModel,assets,updateAsset,metadata,revision};
