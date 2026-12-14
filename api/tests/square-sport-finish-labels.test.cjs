const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),{PGlite}=require('@electric-sql/pglite');
const source=require('../../web/src/data/products.json');
const labels={
 'DM-022-02':['Green strap · silver-tone case','حزام أخضر · علبة بلون فضي','160'],
 'DM-022-05':['Green strap · dark case','حزام أخضر · علبة داكنة','192'],
};
const model=source.products.find(p=>p.id==='square-sport-strap');
test('green Square Sport Strap finishes have distinct bilingual labels and keep their exact photographs',()=>{
 assert.equal(model.variants.filter(v=>v.active).length,5);
 for(const [sku,[en,ar,hero]] of Object.entries(labels)){
  const v=model.variants.find(v=>v.sku===sku);
  assert.deepEqual(v.dial,[en,ar]);
  assert.equal(v.images[0],hero);
 }
});
test('existing store updates only the two known duplicate labels, without changing inventory or identity',async()=>{
 const db=new PGlite();
 try {
  await db.exec(`CREATE TABLE storefront_products(product_id int, store_key text);
    CREATE TABLE product_variants(id int,product_id int,sku text,name_en text,name_ar text,
    image_url text,presentation jsonb,inventory_quantity int,selling_price numeric(18,3),status text);`);
  await db.query("INSERT INTO storefront_products VALUES (22,'square-sport-strap'), (33,'another-watch')");
  const old=['Green strap · dark bezel','حزام أخضر · إطار داكن'];
  const insert=(id,product,sku,hero,names=old,image=hero)=>db.query(
   'INSERT INTO product_variants VALUES ($1,$2,$3,$4,$5,$6,$7,100,10.000,\'ACTIVE\')',
   [id,product,sku,...names,'/media/'+image,JSON.stringify({images:[hero]})]);
  await insert(41,22,'DM-022-02','160'); await insert(61,22,'DM-022-05','192');
  await insert(71,33,'DM-099-01','160');
  const rows=async()=>(await db.query('SELECT * FROM product_variants ORDER BY id')).rows;
  const before=await rows();
  const migration=fs.readFileSync(require.resolve('../src/db/migrations/008-square-sport-finish-labels.sql'),'utf8');
  await db.exec(migration);
  const expected=before.map(row=>{
   const label=labels[row.sku];
   return label?{...row,name_en:label[0],name_ar:label[1]}:row;
  });
  assert.deepEqual(await rows(),expected);
  await db.exec(migration);
  assert.deepEqual(await rows(),expected);
  await db.query('UPDATE product_variants SET name_en=$1,name_ar=$2,image_url=$3 WHERE id=41',[...old,'/media/192']);
  await db.query('UPDATE product_variants SET name_en=$1,name_ar=$2 WHERE id=61',['Owner custom finish','تسمية خاصة']);
  const changed=await rows();
  await db.exec(migration);
  assert.deepEqual(await rows(),changed,'Do not overwrite independently edited labels or photographs');
 }finally{await db.close()}
});
