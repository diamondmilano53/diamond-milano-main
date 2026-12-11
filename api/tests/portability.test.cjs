const {test,before,after} = require('node:test');
const assert = require('node:assert/strict');
const {db,app,request,setup,product,checkout} = require('./fixture.cjs');
let token,category,base,variant;
const admin = (method,path,body) => request(app)[method]('/api/admin'+path).set('Authorization','Bearer '+token).send(body);

before(async () => {
 token = await setup();
 category = (await admin('post','/categories',{name_en:'TEST hardware',slug:'test-hardware'})).body.id;
 const created = await admin('post','/products',product(category,null,{name_en:'TEST work gloves',name_ar:'',slug:'test-work-gloves'}));
 assert.equal(created.status,200,JSON.stringify(created.body));
 base = created.body.id;
});
after(() => db.pool.end());

test('ordinary retail variants need neither a colour nor Arabic translation',async () => {
 const created = await admin('post','/products/'+base+'/variants',{name_en:'Size L / pack of 2',status:'ACTIVE',stock_status:'IN_STOCK',inventory_quantity:3});
 assert.equal(created.status,200,JSON.stringify(created.body));
 assert.equal(created.body.color_hex,null);
 assert.equal(created.body.name_ar,'');
 variant = created.body.id;
 assert.equal((await admin('put','/products/'+base+'/variants',{enabled:true})).status,200);
 const enabled = await request(app).get('/api/products/test-work-gloves');
 assert.equal(enabled.body.product.variants[0].name_en,'Size L / pack of 2');
 const invalid = await admin('post','/products/'+base+'/variants',{name_en:'Other size',color_hex:'#nope',status:'ACTIVE',stock_status:'IN_STOCK'});
 assert.equal(invalid.status,400);
});

test('generic variant checkout reserves stock and stores purchase snapshots',async () => {
 const placed = await request(app).post('/api/checkout').send(checkout(base,{items:[{productId:base,variantId:variant,qty:2}]}));
 assert.equal(placed.status,201,JSON.stringify(placed.body));
 const tracked = await request(app).get('/api/orders/'+placed.body.order.order_number).set('X-Order-Token',placed.body.tracking_token);
 assert.equal(tracked.status,200);
 assert.equal(tracked.body.items[0].product_name_en,'TEST work gloves');
 assert.equal(tracked.body.items[0].variant_name_en,'Size L / pack of 2');
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[variant])).rows[0].inventory_quantity,1);
});

test('recommendations use catalogue categories instead of beauty-product rules',async () => {
 const other = (await admin('post','/categories',{name_en:'TEST office',slug:'test-office',priority:999})).body.id;
 const related = await admin('post','/products',product(category,null,{name_en:'TEST drill bits',name_ar:'',slug:'test-drill-bits',priority:0}));
 const unrelated = await admin('post','/products',product(other,null,{name_en:'TEST printer paper',name_ar:'',slug:'test-printer-paper',priority:999,routine_step:'cleanser'}));
 assert.equal(related.status,200);
 assert.equal(unrelated.status,200);
 const rec = await request(app).get('/api/recommendations?ids='+base);
 assert.equal(rec.status,200,JSON.stringify(rec.body));
 assert.equal(rec.body.products[0].id,related.body.id);
 assert.ok(rec.body.products.every(p=>p.id!==base));
});

test('category-specific public specifications are configured through custom fields',async () => {
 assert.equal((await admin('put','/settings/product-fields',{definitions:[{key:'material',type:'text',label_en:'Material',visible:true},{key:'internal_reference',type:'text',label_en:'Internal reference',visible:false}]})).status,200);
 const saved = await admin('put','/products/'+base,product(category,null,{name_en:'TEST work gloves',name_ar:'',slug:'test-work-gloves',custom_fields:{material:'Cotton',internal_reference:'TEST private'}}));
 assert.equal(saved.status,200,JSON.stringify(saved.body));
 const detail = (await request(app).get('/api/products/test-work-gloves')).body.product;
 assert.deepEqual(detail.custom_field_display,[{label_en:'Material',label_ar:'',value:'Cotton'}]);
 assert.equal(detail.custom_fields,undefined);
});
