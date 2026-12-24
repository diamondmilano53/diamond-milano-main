const db=require('../db'),{fail}=require('../utils/http'),money=require('../utils/money');
const identity=require('./watch-identity');
const content=require('./catalogue-content');
const pair=(value,max=1200)=>{if(!Array.isArray(value)||value.length!==2)fail('English and Arabic text are required.');return value.map(v=>text(v,max))};
function text(value,max=500,required=false){if(typeof value!=='string')fail('Text is required.');const result=value.replace(/[\x00-\x1f\x7f]/g,' ').trim();if(result.length>max||required&&!result)fail('Text is missing or too long.');return result}
function price(value){if(value==null||value==='')return null;const result=money.format(value);if(Number(result)>1000000)fail('Price is too large.');return result}
const presentationKeys=['finish','tone','caseDescription','bandDescription','modelImage','collection','styleCategories','specs','featured','isNew'];
const presentation=value=>Object.fromEntries(presentationKeys.filter(k=>value[k]!==undefined).map(k=>[k,value[k]]));
async function library(connection=db,publicOnly=false){
 const metadata=publicOnly?"jsonb_build_object('detail',metadata->'detail','width',metadata->'width','height',metadata->'height') AS metadata":'metadata';
 const [media,assets,photos,variants]=await Promise.all([
  connection.query('SELECT key,url,'+metadata+' FROM storefront_media ORDER BY key'),
  connection.query('SELECT id,url,width,height,purpose FROM media_assets'),
  connection.query('SELECT id,cloudinary_url url,width,height FROM product_images'),
  connection.query('SELECT id,image_url url FROM product_variants WHERE image_url IS NOT NULL')
 ]);
 const result=Object.fromEntries(media.rows.map(r=>[r.key,{...require('./media').publicMetadata(r.metadata),url:r.url}]));
 for(const asset of assets.rows)if(!Object.values(result).some(v=>v.url===asset.url))result['asset-'+asset.id]={url:asset.url,sourceName:'Uploaded '+asset.purpose,width:asset.width,height:asset.height};
 for(const row of photos.rows)if(!Object.values(result).some(v=>v.url===row.url))result['native-'+row.id]={url:row.url,width:row.width,height:row.height,sourceName:'Product photograph'};
 for(const row of variants.rows)if(!Object.values(result).some(v=>v.url===row.url))result['variant-'+row.id]={url:row.url,sourceName:'Colour photograph'};
 return result;
}
async function load(admin=false,connection=db){
 const [images,productRows]=await Promise.all([library(connection,!admin),connection.query("SELECT p.id,p.sku,p.slug,p.name_en,p.name_ar,p.short_description_en,p.short_description_ar,p.selling_price,p.price_on_request,p.status,p.stock_status,p.inventory_quantity,s.store_key,s.presentation,c.slug category_slug FROM products p LEFT JOIN storefront_products s ON s.product_id=p.id JOIN categories c ON c.id=p.category_id WHERE p.deleted_at IS NULL "+(admin?'':"AND p.status='ACTIVE' AND c.status='ACTIVE'")+" ORDER BY p.id")]);
 const rows=productRows.rows;
 const variantsPromise=connection.query('SELECT id,product_id,storefront_index,name_en,name_ar,sku,image_url,presentation,status,price_on_request,selling_price,stock_status,inventory_quantity FROM product_variants WHERE product_id=ANY($1::int[]) ORDER BY product_id,storefront_index NULLS LAST,id',[rows.map(p=>p.id)]);
 const [variantRows,photoRows]=await Promise.all([variantsPromise,connection.query('SELECT id,product_id,cloudinary_url,image_order,source_filename,width,height FROM product_images WHERE product_id=ANY($1::int[]) ORDER BY product_id,image_order,id',[rows.map(p=>p.id)])]);
 const variants=variantRows.rows,photos=photoRows.rows;
 for(const v of variants)if(v.image_url&&!Object.values(images).some(i=>i.url===v.image_url))images['variant-'+v.id]={url:v.image_url,sourceName:'Colour photograph'};
 for(const image of photos){if(!Object.values(images).some(i=>i.url===image.cloudinary_url))images['native-'+image.id]={url:image.cloudinary_url,sourceName:image.source_filename||'Product photograph',width:image.width,height:image.height}}
 const keyFor=url=>Object.keys(images).find(key=>images[key].url===url);
 const products=rows.map(p=>{const meta=p.presentation||{},native=variants.filter(v=>v.product_id===p.id),gallery=photos.filter(i=>i.product_id===p.id).map(i=>keyFor(i.cloudinary_url)).filter(Boolean);const finishes=[];
  for(const [position,v] of native.entries()){let keys=v.presentation?.images||[];if(v.image_url&&keyFor(v.image_url)!==keys[0])keys=[keyFor(v.image_url),...keys.filter(k=>k!==keyFor(v.image_url))].filter(Boolean);if(!keys.length)keys=[keyFor(v.image_url),...gallery].filter(Boolean);const index=v.storefront_index??position;while(finishes.length<=index)finishes.push({active:false,sku:'',dial:['',''],images:[]});finishes[index]={...v.presentation,gender:['men','women','unisex'].includes(v.presentation?.gender)?v.presentation.gender:'review',brand:identity.brandOf(v.sku,v.presentation||{}),nativeId:v.id,sku:v.sku,dial:[v.name_en,v.name_ar],images:keys,active:v.status==='ACTIVE',...(admin?{inventoryQuantity:v.inventory_quantity}:{}),price:v.price_on_request===true||v.price_on_request==null&&p.price_on_request?null:v.selling_price??p.selling_price,stock:p.stock_status==='OUT_OF_STOCK'||v.stock_status==='OUT_OF_STOCK'?0:v.inventory_quantity}}
  if(!finishes.length)finishes.push({sku:p.sku,dial:['Original finish','اللون الأصلي'],images:gallery,active:true,...(admin?{inventoryQuantity:p.inventory_quantity}:{}),price:p.price_on_request?null:p.selling_price,stock:p.stock_status==='OUT_OF_STOCK'?0:p.inventory_quantity});
  for(const v of finishes){const english=identity.publicName(p.sku,p.name_en||p.name_ar,v),arabic=identity.publicName(p.sku,p.name_en||p.name_ar,v,true);v.modelName=[english,arabic===(p.name_en||p.name_ar)&&p.name_ar?p.name_ar:arabic];}
  return {collection:'Everyday Icons',styleCategories:['Classic'],specs:{movement:null,caseSizeMm:null,strapMaterial:null,bandStyle:'Bracelet'},...meta,id:p.store_key||'product-'+p.id,nativeId:p.id,slug:p.slug,sku:p.sku,name:identity.publicName(p.sku,p.name_en||p.name_ar),nameAr:p.name_ar||'',description:[p.short_description_en,p.short_description_ar],category:'review',brand:finishes.every(v=>v.brand===finishes[0]?.brand)?finishes[0]?.brand:null,published:p.status==='ACTIVE',...(admin?{archived:p.status==='ARCHIVED'}:{}),stockStatus:p.stock_status,variants:finishes};
 }).filter(p=>admin||p.variants.some(v=>v.active)).map(p=>admin?p:content.publicProduct(p));
 let media=Object.entries(images);
 if(!admin){
  const home=await require('./commerce-settings').getSettings('storefront_content',connection);
  const publicKeys=new Set(['120',home.heroImage,home.bannerImage]);
  for(const product of products){
   publicKeys.add(product.modelImage || 'model-'+product.id);
   for(const variant of product.variants){
    if(!variant.active)continue;
    for(const key of variant.images)publicKeys.add(key);
    publicKeys.add(variant.wristImage);
    for(const role of ['dialImage','braceletImage','backImage','bannerImage','detailImage'])publicKeys.add(variant.aplus?.[role]);
   }
  }
  media=media.filter(([key])=>publicKeys.has(key));
 }
 return {products,images:admin?images:Object.fromEntries(media.map(([k,v])=>[k,v.url])),details:Object.fromEntries(media.map(([k,v])=>[k,v.detail||{width:v.width||1000,height:v.height||1300}]))};
}
function validate(body,images){
 if(!body||typeof body!=='object'||Array.isArray(body))fail('A watch is required.');
 const id=text(body.id,80,true),slug=text(body.slug,150,true);if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(id)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))fail('Use a valid watch ID and URL.');
 if(!['men','women','unisex','review'].includes(body.category)||typeof body.published!=='boolean')fail('Check the collection and listing status.');
 const result={id,slug,sku:text(body.sku,40,true),name:text(body.name,120,true),description:pair(body.description),category:body.category,published:body.published};
 if(body.nameAr!==undefined)result.nameAr=text(body.nameAr,120);
 for(const key of ['caseDescription','bandDescription'])result[key]=pair(body[key]||['',''],400);
 result.collection=text(body.collection||'Everyday Icons',100);result.styleCategories=Array.isArray(body.styleCategories)?body.styleCategories.filter(v=>['Classic','Sport','Heritage','Gold'].includes(v)):['Classic'];result.featured=body.featured===true;result.isNew=body.isNew===true;
 const specs=body.specs||{};if(specs.movement!=null&&!['Quartz','Automatic','Solar'].includes(specs.movement))fail('Choose a movement or leave it unconfirmed.');if(specs.caseSizeMm!=null&&(typeof specs.caseSizeMm!=='number'||!Number.isFinite(specs.caseSizeMm)||specs.caseSizeMm<10||specs.caseSizeMm>70))fail('Enter a valid case size.');result.specs={movement:specs.movement||null,caseSizeMm:specs.caseSizeMm??null,strapMaterial:specs.strapMaterial?text(specs.strapMaterial,100):null,bandStyle:text(specs.bandStyle||'Bracelet',60)};
 result.modelImage=text(body.modelImage||'',100);if(result.modelImage&&!images[result.modelImage])fail('Choose an editorial image from the library.');
 if(!Array.isArray(body.variants)||body.variants.length<1||body.variants.length>200)fail('Add between one and 200 colours.');
 result.variants=body.variants.map(v=>{if(!v||typeof v!=='object'||Array.isArray(v))fail('Check the colour fields.');if(typeof(v.active??true)!=='boolean')fail('Check the colour listing status.');if(!Array.isArray(v.images)||v.images.length<1||v.images.length>30||v.images.some(k=>!images[k])||new Set(v.images).size!==v.images.length)fail('Choose 1–30 different photographs for each colour.');if(v.stock!=null&&(!Number.isSafeInteger(v.stock)||v.stock<0||v.stock>1000000))fail('Enter a whole stock quantity or leave it blank.');const a=v.aplus||{};if(typeof a!=='object'||Array.isArray(a))fail('Check the A+ details.');const aplus={};for(const role of ['dialImage','braceletImage','backImage','bannerImage','detailImage']){aplus[role]=a[role]||'';if(aplus[role]&&!images[aplus[role]])fail('Choose A+ images from the library.')}for(const key of ['headline','description'])aplus[key]=pair(a[key]||['','']);for(const key of ['dialCrop','braceletCrop'])if(a[key]!=null){const c=a[key];if(!Array.isArray(c)||c.length!==3||c.some(n=>typeof n!=='number'||!Number.isFinite(n))||c[0]<0||c[0]>1||c[1]<0||c[1]>1||c[2]<1||c[2]>6)fail('Check the close-up crop.');aplus[key]=c}const extra={gender:'review',brand:null,alsoUnisex:v.alsoUnisex===true};
  if(v.alsoUnisex!==undefined&&typeof v.alsoUnisex!=='boolean')fail('Check the Unisex listing choice.');
  if(v.brand!=null){if(!Object.hasOwn(identity.brandNames,v.brand))fail('Choose a verified watch brand or REVIEW.');extra.brand=v.brand;}
  if(v.gender){if(!['women','men','unisex','review'].includes(v.gender))fail('Choose a valid gender for this finish.');extra.gender=v.gender}
  if(v.edition)extra.edition=pair(v.edition,80);
  if(v.dialColour)extra.dialColour=text(v.dialColour,50);
  if(v.wristImage){if(typeof v.wristImage!=='string'||!images[v.wristImage])fail('Choose a wrist image from the library.');extra.wristImage=v.wristImage}
  return {...extra,sku:text(v.sku,40,true),dial:pair(v.dial,150),images:v.images,active:v.active!==false,price:price(v.price),stock:v.stock??null,aplus}});
 if(new Set(result.variants.map(v=>v.sku)).size!==result.variants.length)fail('Every colour needs a unique reference.');return result;
}
async function save(body,adminId){
 const images=await library(),value=validate(body,images),client=await db.pool.connect();
 try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['storefront:'+value.id]);const existing=(await client.query("SELECT p.id,p.slug,p.status FROM products p LEFT JOIN storefront_products s ON s.product_id=p.id WHERE s.store_key=$1 OR ('product-'||p.id::text)=$1 FOR UPDATE OF p",[value.id])).rows[0];if(existing&&existing.slug!==value.slug)fail('Existing URLs stay fixed to preserve links.');if(existing?.status==='ARCHIVED')fail('Restore this archived model as unlisted before editing it.',409);
 const old=existing?(await client.query('SELECT sku,storefront_index FROM product_variants WHERE product_id=$1 ORDER BY storefront_index',[existing.id])).rows:[];if(value.variants.length<old.length||old.some(v=>value.variants[v.storefront_index]?.sku!==v.sku))fail('Keep existing colour references; unlist a colour instead of deleting it.');
 if(existing&&body.expectedState){
  const expected=body.expectedState,stamp="to_char(updated_at AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"')";
  const parent=(await client.query('SELECT '+stamp+' revision FROM products WHERE id=$1',[existing.id])).rows[0];
  const variants=(await client.query('SELECT id,inventory_quantity,'+stamp+' revision FROM product_variants WHERE product_id=$1 ORDER BY id FOR UPDATE',[existing.id])).rows;
  if(!expected||parent.revision!==expected.updatedAt||!expected.variants||variants.some(v=>!expected.variants[v.id]||expected.variants[v.id].updatedAt!==v.revision||expected.variants[v.id].quantity!==v.inventory_quantity)||Object.keys(expected.variants).length!==variants.length)fail('This watch changed while you were editing. Reopen it before saving so current stock is kept.',409);
 }
 if(!existing)await client.query('SELECT pg_advisory_xact_lock(5091031)');
 const duplicate=await client.query('SELECT id FROM product_variants WHERE sku=ANY($1::text[]) AND ($2::int IS NULL OR product_id<>$2) LIMIT 1',[value.variants.map(v=>v.sku),existing?.id||null]);if(duplicate.rows.length)fail('A colour reference is already used.',409);
 await client.query("INSERT INTO categories(slug,name_en,name_ar) VALUES('review','All Watches · audience to review','كل الساعات · الفئة قيد المراجعة') ON CONFLICT(slug) DO NOTHING");
 const category=(await client.query('SELECT id FROM categories WHERE slug=$1',[value.category])).rows[0];if(!category)fail('Collection not configured.');const priced=value.variants.map(v=>v.price).filter(v=>v!==null),base=priced.length?Math.min(...priced.map(Number)).toFixed(3):'0.000';
 let productId=existing?.id;const fields=[value.name,value.description[0],value.description[1],value.sku,value.slug,category.id,base,priced.length===0,value.published?'ACTIVE':'INACTIVE'];
 if(productId)await client.query('UPDATE products SET name_en=$1,short_description_en=$2,short_description_ar=$3,sku=$4,slug=$5,category_id=$6,selling_price=$7,price_on_request=$8,status=$9,variants_enabled=true,updated_at=NOW() WHERE id=$10',[...fields,productId]);
 else productId=(await client.query("INSERT INTO products(name_en,short_description_en,short_description_ar,sku,slug,category_id,selling_price,price_on_request,status,variants_enabled,currency,source_url,source_identity_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,true,$10,$11,$12) RETURNING id",[...fields,money.currency(),'diamond-milano:'+value.id,require('node:crypto').createHash('sha256').update('diamond-milano:'+value.id).digest('hex')])).rows[0].id;
 if(value.nameAr!==undefined)await client.query('UPDATE products SET name_ar=$2 WHERE id=$1',[productId,value.nameAr]);
 await client.query('INSERT INTO storefront_products(product_id,store_key,presentation) VALUES($1,$2,$3) ON CONFLICT(product_id) DO UPDATE SET presentation=EXCLUDED.presentation',[productId,value.id,JSON.stringify(presentation(value))]);
 for(const [index,v] of value.variants.entries()){const parameters=[productId,index,v.dial[0],v.dial[1],v.sku,images[v.images[0]].url,v.stock===0?'OUT_OF_STOCK':'IN_STOCK',v.stock,v.active?'ACTIVE':'DRAFT',v.price,v.price===null,JSON.stringify({images:v.images,aplus:v.aplus,gender:v.gender,alsoUnisex:v.alsoUnisex,brand:v.brand,edition:v.edition,wristImage:v.wristImage,dialColour:v.dialColour})];await client.query('INSERT INTO product_variants(product_id,storefront_index,name_en,name_ar,sku,image_url,stock_status,inventory_quantity,status,selling_price,price_on_request,presentation) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(product_id,storefront_index) WHERE storefront_index IS NOT NULL DO UPDATE SET name_en=EXCLUDED.name_en,name_ar=EXCLUDED.name_ar,image_url=EXCLUDED.image_url,stock_status=EXCLUDED.stock_status,inventory_quantity=EXCLUDED.inventory_quantity,status=EXCLUDED.status,selling_price=EXCLUDED.selling_price,price_on_request=EXCLUDED.price_on_request,presentation=EXCLUDED.presentation,updated_at=NOW()',parameters)}
 const activeBrands=[...new Set(value.variants.filter(v=>v.active).map(v=>v.brand))];
 let brandId=null;
 if(activeBrands.length===1&&activeBrands[0])brandId=(await client.query('INSERT INTO brands(name,slug) VALUES($1,$2) ON CONFLICT(slug) DO UPDATE SET slug=EXCLUDED.slug RETURNING id',[identity.brandNames[activeBrands[0]],activeBrands[0]])).rows[0].id;
 await client.query('UPDATE products SET brand_id=$2 WHERE id=$1',[productId,brandId]);
 await client.query('DELETE FROM product_images WHERE product_id=$1',[productId]);for(const [index,key] of [...new Set(value.variants.flatMap(v=>v.images))].entries())await client.query('INSERT INTO product_images(product_id,cloudinary_url,image_order,alt_en) VALUES($1,$2,$3,$4)',[productId,images[key].url,index+1,value.name]);
 if(adminId)await require('./commerce-settings').audit(adminId,'storefront.product.save',productId,{},client);await client.query('COMMIT');
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
 return (await load(true)).products.find(p=>p.id===value.id);
}
module.exports={load,save,validate,library,text,pair,price,presentation};
