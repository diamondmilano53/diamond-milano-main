process.env.STOREFRONT_ENABLED='true';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {db,app,request,setup}=require('./fixture.cjs');
const base='/api/storefront/admin/control/catalogue-workspace',origin='http://localhost:5173';let cookie,csrf;
const call=(method,path='',body,token=csrf)=>request(app)[method](base+path).set('Origin',origin).set('Cookie',cookie).set('X-CSRF-Token',token).send(body);
before(async()=>{await setup();await require('../scripts/import-diamond.cjs').importCatalogue();const login=await request(app).post('/api/storefront/admin/login').set('Origin',origin).send({username:'test-admin@example.invalid',password:'Isolated-test-password!'});assert.equal(login.status,200);cookie=login.headers['set-cookie'].find(value=>value.startsWith('dm_retail_owner=')).split(';')[0];csrf=login.body.csrf});
after(()=>db.pool.end());
async function current(){const response=await call('get');assert.equal(response.status,200,JSON.stringify(response.body));return response.body}
function command(data,p,v,extra={}){const revision=data.revisions[p.nativeId];return {sku:v.sku,quantity:v.inventoryQuantity,expectedQuantity:v.inventoryQuantity,price:v.price,active:v.active,reason:'Isolated stock-count review',expectedProductUpdatedAt:revision.updatedAt,expectedVariantUpdatedAt:revision.variants[v.sku].updatedAt,...extra}}
test('canonical workspace preserves the full model roster, inactive identities and exact revision stamps',async()=>{
 const data=await current(),source=require('../../web/src/data/products.json');assert.equal(data.products.length,28);assert.equal(data.products.flatMap(p=>p.variants).length,source.products.flatMap(p=>p.variants).length);
 for(const p of data.products)for(const v of p.variants){assert.ok(v.sku);assert.ok(v.nativeId);assert.match(data.revisions[p.nativeId].updatedAt,/\.\d{6}Z$/);assert.match(data.revisions[p.nativeId].variants[v.sku].updatedAt,/\.\d{6}Z$/);assert.equal(data.revisions[p.nativeId].variants[v.sku].quantity,v.inventoryQuantity)}
 assert.equal(data.products.flatMap(p=>p.variants).filter(v=>v.active).length,172);
});
test('quick SKU update keeps zero distinct from unknown, priced zero distinct from quote-only, and preserves media/identity',async()=>{
 let data=await current(),p=data.products.find(p=>p.id==='juste'),v=p.variants[0];const images=structuredClone(v.images),aplus=structuredClone(v.aplus),ids=p.variants.map(v=>[v.sku,v.nativeId]);
 const patch=()=>'/models/'+p.nativeId+'/skus/'+v.nativeId;
 const stale=command(data,p,v,{quantity:0,price:'0.000'});let response=await call('patch',patch(),stale);assert.equal(response.status,200,JSON.stringify(response.body));
 assert.equal((await call('patch',patch(),stale)).status,409);
 data=await current();p=data.products.find(p=>p.id==='juste');v=p.variants[0];assert.equal(v.inventoryQuantity,0);assert.equal(v.stock,0);assert.equal(v.price,'0.000');assert.deepEqual(v.images,images);assert.deepEqual(v.aplus,aplus);assert.deepEqual(p.variants.map(v=>[v.sku,v.nativeId]),ids);
 response=await call('patch',patch(),command(data,p,v,{quantity:null,price:null,active:false}));assert.equal(response.status,200,JSON.stringify(response.body));
 data=await current();p=data.products.find(p=>p.id==='juste');v=p.variants[0];assert.equal(v.inventoryQuantity,null);assert.equal(v.stock,null);assert.equal(v.price,null);assert.equal(v.active,false);assert.deepEqual(v.images,images);assert.deepEqual(v.aplus,aplus);assert.equal(p.variants[1].nativeId,ids[1][1]);
 const audit=(await db.query("SELECT details FROM admin_audit_log WHERE action='catalogue.sku.quick-edit' ORDER BY id DESC LIMIT 1")).rows[0].details;assert.equal(audit.before.quantity,0);assert.equal(audit.after.quantity,null);assert.equal(audit.after.price,null);assert.equal(audit.sku,v.sku);
});
test('stale parent revisions reject independent SKU and model writes and invalid input cannot mutate data',async()=>{
 const data=await current(),p=data.products.find(p=>p.id==='timeme'),v=p.variants[0],other=p.variants[1],url='/models/'+p.nativeId;
 assert.equal((await call('patch',url+'/skus/'+v.nativeId,command(data,p,v,{quantity:5,price:'1.001'}))).status,200);
 assert.equal((await call('patch',url+'/skus/'+other.nativeId,command(data,p,other,{quantity:9}))).status,409);
 assert.equal((await call('patch',url,{published:false,expectedUpdatedAt:data.revisions[p.nativeId].updatedAt,reason:'Stale model change'})).status,409);
 const fresh=await current(),fp=fresh.products.find(row=>row.id===p.id),fv=fp.variants[0];
 for(const invalid of [{quantity:-1},{quantity:1.5},{quantity:1000001},{price:'1.0001'},{active:'yes'},{reason:''},{sku:'different-sku'}])assert.ok([400,409].includes((await call('patch',url+'/skus/'+fv.nativeId,command(fresh,fp,fv,invalid))).status));
 const after=(await current()).products.find(row=>row.id===p.id).variants[0];assert.equal(after.inventoryQuantity,5);assert.equal(after.price,'1.001');
 assert.equal((await call('patch',url,{stockStatus:'OUT_OF_STOCK',expectedUpdatedAt:fresh.revisions[p.nativeId].updatedAt,reason:'Isolated availability check'})).status,200);
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[fv.nativeId])).rows[0].inventory_quantity,5);
});
test('a delivery-style deduction without updated_at still invalidates an open quick edit',async()=>{
 const data=await current(),p=data.products.find(p=>p.id==='fleur'),v=p.variants[0],body=command(data,p,v,{quantity:25});
 await db.query('UPDATE product_variants SET inventory_quantity=4 WHERE id=$1',[v.nativeId]);
 assert.equal((await call('patch','/models/'+p.nativeId+'/skus/'+v.nativeId,body)).status,409);
 assert.equal((await db.query('SELECT inventory_quantity FROM product_variants WHERE id=$1',[v.nativeId])).rows[0].inventory_quantity,4);
});
test('assets are server-paged, searchable by exact SKU and carry real gallery/A+ associations',async()=>{
 const data=await current(),p=data.products.find(p=>p.id==='forma'),v=p.variants[0];
 const response=await call('get','/assets?search='+encodeURIComponent(v.sku)+'&limit=2');assert.equal(response.status,200,JSON.stringify(response.body));assert.ok(response.body.total>0);assert.ok(response.body.assets.length<=2);assert.ok(response.body.assets.every(asset=>asset.usage.some(usage=>usage.sku===v.sku)));
 assert.equal((await call('get','/assets?limit=1000')).status,400);
 assert.equal((await call('get','/assets?offset=-1')).status,400);
});
test('DAM alias, collection, tags and bilingual context labels persist without changing URL or original metadata',async()=>{
 const key='isolated-unused-dam',url='/media/isolated-original.webp';await db.query('INSERT INTO storefront_media(key,url,metadata) VALUES($1,$2,$3)',[key,url,JSON.stringify({sourceName:'original-filename.webp',width:80,height:90,detail:{dialCrop:[.5,.4,2]}})]);
 const body={expectedRevision:'original',alias:'Studio detail',folder:'Campaign studies',tags:['Dial','Silver','Dial'],assetType:'ai-styling',alt:{library:['Silver studio arrangement','تكوين استوديو فضي'],'sku-DM-003-01':['Exact colour illustration','تصوير اللون المحدد']}};
 const result=await call('patch','/assets/'+key,body);assert.equal(result.status,200,JSON.stringify(result.body));assert.ok(result.body.revision);assert.deepEqual(result.body.tags,['Dial','Silver']);assert.equal((await call('patch','/assets/'+key,body)).status,409);
 const row=(await db.query('SELECT * FROM storefront_media WHERE key=$1',[key])).rows[0];assert.equal(row.url,url);assert.equal(row.metadata.sourceName,'original-filename.webp');assert.deepEqual(row.metadata.detail.dialCrop,[.5,.4,2]);assert.deepEqual(row.metadata.adminWorkspace.alt.library,body.alt.library);
 const list=await call('get','/assets?search=Studio%20detail&folder=Campaign%20studies&type=ai-styling&usage=unreferenced');assert.equal(list.body.assets.length,1);assert.equal(list.body.assets[0].key,key);assert.equal(list.body.assets[0].editable,true);assert.ok(list.body.coverage.includes('No deletion safety'));
 assert.equal((await call('patch','/assets/'+key,{...body,expectedRevision:result.body.revision,tags:new Array(21).fill('tag')})).status,400);
});
test('direct API reads/writes enforce catalogue capability and inherited CSRF',async()=>{
 assert.equal((await request(app).get(base)).status,401);
 for(const role of ['ORDER_MANAGER','CATALOG_MANAGER']){
  const user=(await db.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',[role,role.toLowerCase()+'@workspace.invalid','unusable-isolated-hash',role])).rows[0],token=require('../src/middleware/auth').issue(user,'admin');
  const response=await request(app).get(base+'/assets').set('Authorization','Bearer '+token);assert.equal(response.status,role==='CATALOG_MANAGER'?200:403);
  const update=await request(app).patch(base+'/models/1').set('Origin',origin).set('Cookie','dm_retail_owner='+token).set('X-CSRF-Token',require('../src/services/storefront-session').csrf(token)).send({published:false,expectedUpdatedAt:'2020-01-01T00:00:00.000000Z',reason:'Permission fixture'});assert.equal(update.status,role==='ORDER_MANAGER'?403:409);
 }
 assert.equal((await call('patch','/models/1',{published:false},'wrong')).status,403);
});
