process.env.STOREFRONT_ENABLED='true';
const {test,before,after,mock}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {db,app,request,setup}=require('./fixture.cjs'),auth=require('../src/middleware/auth'),session=require('../src/services/storefront-session');
const media=require('../src/services/media'),Local=require('../src/storage/providers/local');
let directory,owner,catalogue,orders,png,key,archive;
function signed(req,user=owner){return req.set('Origin','http://localhost:5173').set('Host','localhost:5173').set('Cookie',session.name+'='+user).set('X-CSRF-Token',session.csrf(user))}
const upload=(bytes=png,name='source.png',type='image/png')=>signed(request(app).post('/api/storefront/admin/media?filename='+encodeURIComponent(name))).set('Content-Type',type).send(bytes);
const original=(asset=key,user=owner)=>signed(request(app).get('/api/storefront/admin/control/catalogue-workspace/assets/'+asset+'/original'),user);
before(async()=>{
 owner=await setup();for(const role of ['CATALOG_MANAGER','ORDER_MANAGER']){const user=(await db.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',[role,role.toLowerCase()+'@example.invalid','fixture-hash',role])).rows[0];if(role==='CATALOG_MANAGER')catalogue=auth.issue(user,'admin');else orders=auth.issue(user,'admin')}
 directory=await fs.mkdtemp(path.join(os.tmpdir(),'diamond-originals-test-'));process.env.MEDIA_PROVIDER='local';process.env.STOREFRONT_DATA_DIR=directory;
 png=await require('sharp')({create:{width:40,height:60,channels:3,background:'#123456'}}).png().toBuffer();
});
after(async()=>{mock.restoreAll();assert.ok(path.resolve(directory).startsWith(path.resolve(os.tmpdir())+path.sep+'diamond-originals-test-'));await fs.rm(directory,{recursive:true,force:true});await db.pool.end()});

test('new storefront upload keeps immutable source bytes privately and an optimized stable WebP URL',async()=>{
 const response=await upload();assert.equal(response.status,201,JSON.stringify(response.body));key=response.body.key;assert.equal(response.body.originalAvailable,true);assert.equal(response.body.originalStatus,'stored');assert.match(response.body.url,/^\/media\/uploads\/[a-f0-9]{64}\.webp$/);assert.equal(response.body.originalArchive,undefined);
 const row=(await db.query('SELECT metadata FROM storefront_media WHERE key=$1',[key])).rows[0];archive=row.metadata.originalArchive;assert.equal(archive.provider,'local');assert.equal(archive.bytes,png.length);assert.equal(archive.sha256,crypto.createHash('sha256').update(png).digest('hex'));assert.deepEqual(await fs.readFile(path.join(directory,'originals',archive.key)),png);
 const optimized=await fs.readFile(path.join(directory,response.body.url.split('/').pop()));assert.equal((await require('sharp')(optimized).metadata()).format,'webp');assert.ok(!optimized.equals(png));
 const publicImage=await request(app).get(response.body.url);assert.equal(publicImage.status,200);assert.match(publicImage.headers['content-type'],/image\/webp/);
 const library=await signed(request(app).get('/api/storefront/admin/control/catalogue-workspace/assets'));assert.equal(library.status,200);assert.equal(library.body.originals.supported,true);const asset=library.body.assets.find(row=>row.key===key);assert.equal(asset.originalAvailable,true);assert.equal(asset.originalArchive,undefined);assert.ok(!JSON.stringify(library.body).includes(archive.key));
});

test('source downloads require image permissions, remain attachments/no-store and match exact original bytes',async()=>{
 for(const user of [owner,catalogue]){const response=await original(key,user);assert.equal(response.status,200);assert.deepEqual(response.body,png);assert.match(response.headers['content-type'],/image\/png/);assert.match(response.headers['content-disposition'],/attachment; filename="source.png"/);assert.match(response.headers['cache-control'],/no-store/);assert.equal(response.headers['x-content-type-options'],'nosniff')}
 assert.equal((await original(key,orders)).status,403);assert.equal((await request(app).get('/api/storefront/admin/control/catalogue-workspace/assets/'+key+'/original')).status,401);
 assert.equal((await request(app).get('/media/originals/'+archive.key)).status,404);assert.equal((await request(app).get('/media/uploads/'+archive.key)).status,404);assert.equal((await original('missing')).status,404);
 assert.equal((await db.query("SELECT COUNT(*)::int n FROM admin_audit_log WHERE action='catalogue.asset.original-download'")).rows[0].n,2);
});

test('duplicate optimized images keep the first indexed original without leaking replacement source objects or changing filenames',async()=>{
 const first=(await db.query('SELECT metadata FROM storefront_media WHERE key=$1',[key])).rows[0].metadata;
 const response=await upload(png,'renamed.png');assert.equal(response.status,201);assert.equal(response.body.key,key);assert.equal(response.body.sourceName,'source.png');assert.equal(response.body.originalAvailable,true);
 const second=(await db.query('SELECT metadata FROM storefront_media WHERE key=$1',[key])).rows[0].metadata;assert.deepEqual(second,first);assert.deepEqual(await fs.readdir(path.join(directory,'originals')),[archive.key]);assert.equal((await db.query('SELECT COUNT(*)::int n FROM media_assets')).rows[0].n,1);
});

test('invalid, mislabeled and oversized source bytes never reach private storage',async()=>{
 const before=await fs.readdir(path.join(directory,'originals'));
 assert.equal((await upload(Buffer.from('<svg>not an image</svg>'))).status,400);assert.equal((await upload(png,'wrong.jpg','image/jpeg')).status,400);assert.equal((await upload(Buffer.alloc(4*1024*1024+1))).status,413);
 assert.deepEqual(await fs.readdir(path.join(directory,'originals')),before);
 await assert.rejects(new Local().readOriginal('../secret.png'));await assert.rejects(new Local().deleteOriginal('../secret.png'));
});

test('a failed library transaction cleans its new source and optimized object and leaves the existing upload intact',async()=>{
 const other=await require('sharp')({create:{width:35,height:55,channels:3,background:'#abcdef'}}).png().toBuffer(),query=db.query.bind(db),before=await fs.readdir(directory),originals=await fs.readdir(path.join(directory,'originals'));
 const connect=db.pool.connect.bind(db.pool);mock.method(db.pool,'connect',async()=>{const client=await connect(),real=client.query.bind(client);mock.method(client,'query',async(sql,args)=>{if(String(sql).startsWith('INSERT INTO storefront_media'))throw Error('Isolated index failure');return real(sql,args)});return client});
 try{await assert.rejects(()=>media.uploadLibrary('data:image/png;base64,'+other.toString('base64'),'product',1,{sourceName:'failure.png'}),/Isolated index failure/)}finally{mock.restoreAll()}
 assert.deepEqual(await fs.readdir(directory),before);assert.deepEqual(await fs.readdir(path.join(directory,'originals')),originals);assert.equal((await query('SELECT COUNT(*)::int n FROM media_assets')).rows[0].n,1);assert.equal((await original()).status,200);
});

test('corrupt or path-like archive references cannot read arbitrary data and integrity mismatches return a conflict',async()=>{
 const originalRecord=structuredClone(archive);
 try{
  for(const patch of [{key:'../source.png'},{bytes:4*1024*1024+1},{provider:'r2'},{sha256:'0'.repeat(64)}]){await db.query("UPDATE storefront_media SET metadata=jsonb_set(metadata,'{originalArchive}',$2::jsonb) WHERE key=$1",[key,JSON.stringify({...archive,...patch})]);assert.equal((await original()).status,409)}
 }finally{await db.query("UPDATE storefront_media SET metadata=jsonb_set(metadata,'{originalArchive}',$2::jsonb) WHERE key=$1",[key,JSON.stringify(originalRecord)])}
});

test('mock and Cloudinary configurations report unsupported archival without pretending existing sources were saved',async()=>{
 const previous=process.env.MEDIA_PROVIDER;try{for(const value of ['mock','cloudinary']){process.env.MEDIA_PROVIDER=value;assert.equal(media.originalCapabilities().supported,false)}process.env.MEDIA_PROVIDER='mock';const response=await upload(png,'mock.png');assert.equal(response.status,201);assert.equal(response.body.originalAvailable,false);assert.equal(response.body.originalStatus,'unsupported');assert.equal((await original(response.body.key)).status,404)}finally{process.env.MEDIA_PROVIDER=previous}
});

test('only explicit imported styling metadata supplies the AI type fallback; filenames never certify photographic provenance',async()=>{
 for(const [asset,metadata]of [['explicit-styling',{kind:'styling',sourceName:'camera-photo.webp'}],['filename-only',{sourceName:'ai-styling-photo.webp'}],['staff-typed',{kind:'styling',adminWorkspace:{assetType:'editorial'}}]])await db.query('INSERT INTO storefront_media(key,url,metadata) VALUES($1,$2,$3)',[asset,'/media/'+asset,JSON.stringify(metadata)]);
 const result=await signed(request(app).get('/api/storefront/admin/control/catalogue-workspace/assets'));assert.equal(result.status,200);const type=key=>result.body.assets.find(row=>row.key===key).workspace.assetType;assert.equal(type('explicit-styling'),'ai-styling');assert.equal(type('filename-only'),'unclassified');assert.equal(type('staff-typed'),'editorial');
});
