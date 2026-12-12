const path = require('node:path');
const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const db = require('../src/db');
const catalog = require('../src/services/storefront-catalogue');
const settings = require('../src/services/commerce-settings');

const root = path.resolve(__dirname, '../..');
const marker = 'diamond_colour_listings_v2';
const unique = values => [...new Set(values)];

async function registerStudioMedia(client, source) {
  for (const [key, meta] of Object.entries(source.images)) {
    if (!meta.approvedPngSha256) continue;
    if (!/^aplus-r\d{2}-(?:v\d+[a-z]?|banner|detail)$/.test(key)
        || meta.file !== 'web/public/catalogue/'+key+'.webp') throw Error('Invalid studio asset '+key);
    const bytes = await fs.readFile(path.join(root,meta.file));
    if (createHash('sha256').update(bytes).digest('hex')!==meta.sha256) throw Error('Changed studio asset '+key);
    const result = await client.query(`INSERT INTO storefront_media(key,url,metadata,file_path)
      VALUES ($1,$2,$3,$4) ON CONFLICT(key) DO UPDATE SET file_path=EXCLUDED.file_path,metadata=EXCLUDED.metadata
      WHERE storefront_media.metadata->>'sha256'=EXCLUDED.metadata->>'sha256' RETURNING key`,
      [key,'/media/'+key,{...meta,detail:source.details[key]},meta.file]);
    if (!result.rows.length) throw Error('Media key already belongs to a different file: '+key);
  }
}

// A one-time upgrade for a store that already imported the original 28 models.
// Existing variant IDs and storefront indices are order/cart identities.
async function applyReviewedListings() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[marker]);
    if ((await client.query('SELECT 1 FROM store_settings WHERE key=$1',[marker])).rows.length) {
      await client.query('COMMIT');
      return {imported:false};
    }
    const source = JSON.parse(await fs.readFile(path.join(root,'web/src/data/products.json'),'utf8'));
    await registerStudioMedia(client,source);
    const media = await catalog.library(client);
    for (const product of source.products) {
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['storefront:'+product.id]);
      const parent = (await client.query(`SELECT p.id FROM products p JOIN storefront_products s ON s.product_id=p.id
        WHERE s.store_key=$1 AND p.sku=$2 AND p.deleted_at IS NULL FOR UPDATE OF p`,[product.id,product.sku])).rows[0];
      if (!parent) continue;
      const rows = (await client.query('SELECT * FROM product_variants WHERE product_id=$1 ORDER BY id FOR UPDATE',[parent.id])).rows;
      const bySku = new Map(rows.map(row=>[row.sku,row]));
      let nextIndex = Math.max(-1,...rows.map(row=>row.storefront_index??-1))+1;
      const listing = catalog.validate(product,media);
      for (const [i,variant] of listing.variants.entries()) {
        const current = bySku.get(variant.sku);
        const {images,aplus,gender,alsoUnisex,brand,edition,wristImage,dialColour}=variant;
        const stockParent = bySku.get(product.variants[i].splitFromSku);
        // Keep store uploads on the existing SKU. Split siblings only get their own mapped photography.
        const gallery = unique([...images,...(current?.presentation?.images||[]).filter(k=>!source.images[k]&&media[k])]);
        const presentation = {...current?.presentation,images:gallery,aplus:{...current?.presentation?.aplus,...aplus},gender:Object.hasOwn(current?.presentation||{},'gender')?current.presentation.gender:gender,alsoUnisex:Object.hasOwn(current?.presentation||{},'alsoUnisex')?current.presentation.alsoUnisex:alsoUnisex,brand:Object.hasOwn(current?.presentation||{},'brand')?current.presentation.brand:brand,edition,wristImage,dialColour};
        const imageUrl = media[gallery[0]].url;
        if (current) {
          await client.query(`UPDATE product_variants SET name_en=$2,name_ar=$3,image_url=$4,presentation=$5,
            status=CASE WHEN $6 OR status='ARCHIVED' THEN status ELSE 'DRAFT' END,updated_at=NOW() WHERE id=$1`,
            [current.id,...variant.dial,imageUrl,presentation,variant.active]);
        } else {
          if (!stockParent) throw Error('Cannot match existing inventory for '+variant.sku);
          const status = stockParent.status==='ACTIVE' && stockParent.inventory_quantity==null && stockParent.stock_status==='IN_STOCK'?'ACTIVE':'DRAFT';
          await client.query(`INSERT INTO product_variants(product_id,storefront_index,sku,name_en,name_ar,image_url,
            presentation,price_on_request,status) VALUES ($1,$2,$3,$4,$5,$6,$7,true,$8)`,
            [parent.id,nextIndex++,variant.sku,...variant.dial,imageUrl,presentation,status]);
        }
      }
      // Register the new photographs in the native product gallery as well.
      const urls=unique(listing.variants.filter(v=>v.active).flatMap(v=>v.images.map(key=>media[key].url)));
      const existing=(await client.query('SELECT cloudinary_url,image_order FROM product_images WHERE product_id=$1',[parent.id])).rows;
      const oldUrls=new Set(existing.map(photo=>photo.cloudinary_url));
      let position=Math.max(0,...existing.map(photo=>photo.image_order));
      for (const url of urls.filter(url=>!oldUrls.has(url))) {
        await client.query('INSERT INTO product_images(product_id,cloudinary_url,image_order,alt_en) VALUES($1,$2,$3,$4)',[parent.id,url,++position,product.name]);
      }
      if (['serpentine-round','colour-studio'].includes(product.id)) {
        await client.query('UPDATE products SET short_description_en=$2,short_description_ar=$3 WHERE id=$1',[parent.id,...listing.description]);
        if (product.id==='colour-studio') await client.query("UPDATE storefront_products SET presentation=jsonb_set(presentation,'{specs,bandStyle}',to_jsonb('Bracelet'::text)) WHERE product_id=$1",[parent.id]);
      }
    }
    await settings.setSettings(marker,{appliedAt:new Date().toISOString()},client);
    await client.query('COMMIT');
    return {imported:true,reviewedListings:true};
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {client.release();}
}
module.exports={applyReviewedListings,marker};
