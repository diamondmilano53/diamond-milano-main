process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {db,setup}=require('./fixture.cjs');
const {repair}=require('../scripts/review-catalogue-identity.cjs');
const expected=require('../../tests/fixtures/approved-sku-roster.json');
before(async()=>{await setup();await require('../scripts/import-diamond.cjs').importCatalogue()});
after(()=>db.pool.end());
test('legacy catalogue has a read-only plan, idempotent apply and reversible identity-only repair',async()=>{
 // Reproduce the live data path: model defaults, only JustDate finish audiences,
 // no explicit watch-brand field, and the old DM-001 name.
 await db.query("UPDATE product_variants SET presentation=presentation-'brand'-'alsoUnisex'");
 await db.query("UPDATE product_variants SET presentation=presentation-'gender' WHERE sku NOT LIKE 'DM-002-%'");
 await db.query("UPDATE products SET brand_id=NULL,name_en=CASE WHEN sku='DM-001' THEN 'GMT-Master II' ELSE name_en END");
 await db.query("UPDATE product_variants SET selling_price=7.125,price_on_request=false WHERE sku='DM-003-01'");
 const old=await require('../src/services/whatsapp-orders').create({requestKey:'identity-test-order-2026',details:{fullName:'Isolated Review',phone:'+96599999999',country:'Kuwait',city:'Test',area:'Test',block:'1',street:'Test',building:'1',consent:true},items:[{productId:'timeme',variant:1,quantity:1}]});
 const history=(await db.query('SELECT * FROM orders WHERE order_number=$1',[old.id])).rows[0];
 const before=(await db.query('SELECT id,sku,presentation FROM product_variants ORDER BY id')).rows;
 const dry=await repair(db);assert.equal(dry.dryRun,true);assert.ok(dry.variants.length>153);
 assert.deepEqual((await db.query('SELECT id,sku,presentation FROM product_variants ORDER BY id')).rows,before);
 const first=await repair(db,{apply:true});assert.equal(first.applied,true);
 const current=(await require('../src/services/storefront-catalogue').load()).products;
 for(const row of expected.filter(r=>r.active)){const variant=current.flatMap(p=>p.variants).find(v=>v.sku===row.sku);assert.equal(variant.gender,row.gender,row.sku);assert.equal(variant.brand,row.brand,row.sku);assert.equal(variant.alsoUnisex===true,row.alsoUnisex===true,row.sku);}
 assert.equal(current.find(p=>p.sku==='DM-001').name,'GMT-Master II');
 assert.equal((await repair(db,{apply:true})).alreadyApplied,true);
 await db.query("UPDATE product_variants SET selling_price=8.250 WHERE sku='DM-003-01'");
 assert.equal((await repair(db,{rollback:true})).rolledBack,true);
 assert.deepEqual((await db.query('SELECT id,sku,presentation FROM product_variants ORDER BY id')).rows,before);
 assert.equal((await db.query("SELECT selling_price FROM product_variants WHERE sku='DM-003-01'")).rows[0].selling_price,'8.250');
 assert.deepEqual((await db.query('SELECT * FROM orders WHERE order_number=$1',[old.id])).rows[0],history);
});
test('explicit later staff audience and brand assignments survive a repair',async()=>{
 await db.query("UPDATE product_variants SET presentation=presentation||$1::jsonb WHERE sku='DM-009-07'",[{gender:'unisex',brand:'diamond-milano'}]);
 const plan=await repair(db);assert.ok(!plan.variants.some(v=>v.sku==='DM-009-07'));
 const catalog=await require('../src/services/storefront-catalogue').load();
 assert.equal(catalog.products.flatMap(p=>p.variants).find(v=>v.sku==='DM-009-07').gender,'unisex');
});
