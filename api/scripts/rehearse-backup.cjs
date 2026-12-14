/* Explicit, disposable PostgreSQL backup/restore rehearsal. Never imported by server startup.
 * node api/scripts/rehearse-backup.cjs --run
 * Creates only synthetic operational data in a fresh loopback cluster, restores the
 * actual backup service output into another empty database, then removes both.
 */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),net=require('node:net'),{execFile,spawn}=require('node:child_process');
if(require.main!==module)throw Error('Run the rehearsal as an explicit standalone command.');
if(!process.argv.includes('--run'))throw Error('Pass --run to create and destroy a disposable local PostgreSQL cluster.');
if(process.env.NODE_ENV&&process.env.NODE_ENV!=='test')throw Error('Rehearsal refuses production or other configured runtime modes.');
if(process.env.DATABASE_URL)throw Error('Rehearsal refuses an inherited DATABASE_URL. It never connects to existing databases.');
const root=path.resolve(__dirname,'../..'),bin=process.env.REHEARSAL_POSTGRES_BIN||(process.platform==='win32'?'C:\\Program Files\\PostgreSQL\\18\\bin':'/usr/lib/postgresql/18/bin');
const executable=name=>path.join(bin,name+(process.platform==='win32'?'.exe':''));
const run=(file,args,options={})=>{
 // A Windows postgres child can retain pg_ctl's inherited pipe handles after
 // pg_ctl exits. Its own output is already directed to the owned log file.
 if(path.basename(file).replace(/\.exe$/i,'')==='pg_ctl')return new Promise((resolve,reject)=>{const child=spawn(file,args,{windowsHide:true,stdio:'ignore',...options}),timer=setTimeout(()=>{child.kill();reject(Error('pg_ctl timed out.'))},120000);child.once('error',error=>{clearTimeout(timer);reject(error)});child.once('exit',code=>{clearTimeout(timer);code===0?resolve({stdout:'',stderr:''}):reject(Error('pg_ctl failed with exit '+code))})});
 return new Promise((resolve,reject)=>execFile(file,args,{windowsHide:true,timeout:120000,maxBuffer:1024*1024,...options},(error,stdout,stderr)=>error?reject(Object.assign(Error(path.basename(file)+' failed: '+(stderr||error.message)),{cause:error})):resolve({stdout,stderr})));
};
const freePort=()=>new Promise((resolve,reject)=>{const socket=net.createServer();socket.once('error',reject);socket.listen(0,'127.0.0.1',()=>{const port=socket.address().port;socket.close(error=>error?reject(error):resolve(port))})});
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
let temporary,cluster,started=false,db,backup,connection,restorePool;
const result={kind:'isolated-postgresql-backup-restore',synthetic:true,production:false,startedAt:new Date().toISOString(),checks:[],limitations:['Only database records are covered; source media bytes, external object storage and environment secrets are outside pg_dump.','This rehearsal uses a fresh local PostgreSQL 18 cluster. Production restore permissions, network, storage, scale and operational RTO/RPO require a separately authorized rehearsal.']};
const output=path.join(root,'output','admin-redesign','backup-restore-result.json');
function contained(target,base){const absolute=path.resolve(target),parent=path.resolve(base);if(absolute===parent||!absolute.startsWith(parent+path.sep))throw Error('Cleanup path is outside its owned temporary directory.');return absolute}
async function snapshot(pool){
 const names=(await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(row=>row.tablename),tables={};
 for(const name of names){if(!/^[a-z_][a-z0-9_]*$/.test(name))throw Error('Unexpected table identifier');const rows=(await pool.query('SELECT row_to_json(t)::text AS value FROM public."'+name+'" t ORDER BY row_to_json(t)::text')).rows.map(row=>row.value);tables[name]={count:rows.length,sha256:digest(rows.join('\n'))}}
 const skuRows=(await pool.query('SELECT sku,inventory_quantity,status,image_url FROM product_variants ORDER BY sku')).rows;
 const operational={orders:(await pool.query('SELECT order_number,whatsapp_status,status,customer_name,customer_phone,customer_address,quoted_total,inventory_reserved FROM orders ORDER BY id')).rows,items:(await pool.query('SELECT sku_at_purchase,image_at_purchase,product_path_at_purchase,variant_name_en,variant_name_ar,quantity,price_at_purchase,inventory_reserved_quantity FROM order_items ORDER BY id')).rows,payments:(await pool.query('SELECT provider,provider_invoice_id,status,amount,currency,raw_reference FROM payments ORDER BY id')).rows,history:(await pool.query('SELECT new_status,reason,changed_by_admin_id FROM order_status_history ORDER BY id')).rows,audits:(await pool.query('SELECT action,entity_id,details,admin_id FROM admin_audit_log ORDER BY id')).rows};
 return {tables,skuRows,operational};
}
async function main(){
 for(const name of ['initdb','pg_ctl','pg_dump','pg_restore'])await fs.access(executable(name));
 temporary=await fs.mkdtemp(path.join(os.tmpdir(),'diamond-restore-rehearsal-'));cluster=contained(path.join(temporary,'cluster'),temporary);const port=await freePort();
 Object.assign(process.env,{NODE_ENV:'test',ECOMMERCE_CONFIG_ACK:'true',STOREFRONT_ENABLED:'true',DATABASE_SSL:'false',MEDIA_PROVIDER:'local',PAYMENT_PROVIDER:'mock',PAYMENT_MODE:'test',STORE_CURRENCY:'KWD',CURRENCY_DECIMALS:'3',ORDER_PREFIX:'RESTORE-TEST-',PG_DUMP_PATH:executable('pg_dump'),ADMIN_JWT_SECRET:crypto.randomBytes(48).toString('hex'),CUSTOMER_JWT_SECRET:crypto.randomBytes(48).toString('hex'),ORDER_TRACKING_SECRET:crypto.randomBytes(48).toString('hex')});
 await run(executable('initdb'),['-D',cluster,'-U','dm_rehearsal','--auth-local=trust','--auth-host=trust','--encoding=UTF8','--locale=C']);
 started=true;await run(executable('pg_ctl'),['-D',cluster,'-l',contained(path.join(temporary,'postgres.log'),temporary),'-o','-h 127.0.0.1 -p '+port+' -c max_connections=20','-w','start']);console.log('Disposable PostgreSQL cluster started on loopback.');
 const {Client,Pool}=require('pg'),base='postgresql://dm_rehearsal@127.0.0.1:'+port+'/';connection=new Client({connectionString:base+'postgres'});await connection.connect();
 await connection.query('CREATE DATABASE rehearsal_source');await connection.query('CREATE DATABASE rehearsal_restored');await connection.end();connection=null;
 process.env.DATABASE_URL=base+'rehearsal_source';db=require('../src/db');await require('./migrate.cjs').migrate(db);console.log('Full schema migrated. Importing catalogue records.');await require('./import-diamond.cjs').importCatalogue();console.log('Catalogue import completed.');
 // Synthetic counts only in this freshly created loopback rehearsal database.
 const seeded=await db.query("UPDATE product_variants SET inventory_quantity=100,stock_status='IN_STOCK' WHERE status='ACTIVE' RETURNING id");if(seeded.rows.length!==172)throw Error('Synthetic catalogue did not reconcile.');
 const admin=(await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Synthetic restore operator','restore-operator@example.invalid',$1,'SUPER_ADMIN') RETURNING id",[crypto.randomBytes(48).toString('hex')])).rows[0];
 const customer=(await db.query("INSERT INTO customers(name,email,phone,password_hash,profile_completed) VALUES('Synthetic restore buyer','restore-buyer@example.invalid','+96500000000',$1,true) RETURNING id",[crypto.randomBytes(48).toString('hex')])).rows[0];
 const catalogue=await require('../src/services/storefront-catalogue').load(true),product=catalogue.products.find(p=>p.published&&p.stockStatus!=='OUT_OF_STOCK'&&p.variants.some(v=>v.active&&v.price!=null)),index=product.variants.findIndex(v=>v.active&&v.price!=null),variant=product.variants[index],orders=require('../src/services/whatsapp-orders');
 const order=await orders.create({requestKey:crypto.randomUUID(),details:{consent:true,fullName:'Synthetic restore buyer',phone:'+96500000000',email:'restore-buyer@example.invalid',country:'Kuwait',city:'Synthetic City',area:'Synthetic Area',block:'0',street:'Synthetic street',building:'0',notes:'ISOLATED BACKUP REHEARSAL. No real order or delivery.'},items:[{productId:product.id,variant:index,quantity:2}]},customer.id);
 await orders.update(order.id,{status:'confirmed',quotedTotal:order.total,note:'Synthetic confirmation'},admin.id);await orders.update(order.id,{status:'paid',quotedTotal:order.total,collectionVerified:true,note:'Synthetic funds attestation'},admin.id);await orders.update(order.id,{status:'fulfilled',quotedTotal:order.total,deliveryConfirmed:true,note:'Synthetic delivery attestation'},admin.id);
 await require('../src/services/commerce-settings').audit(admin.id,'backup.rehearsal.fixture',order.nativeId,{synthetic:true,sku:variant.sku});
 const before=await snapshot(db);if(before.operational.orders.length!==1||before.operational.payments.length!==1||!before.operational.items[0].image_at_purchase||before.operational.orders[0].whatsapp_status!=='fulfilled')throw Error('Synthetic source fixture is incomplete.');
 result.checks.push('Fresh loopback-only PostgreSQL 18 cluster; all migrations and actual catalogue records imported without modifying source assets.','One synthetic customer/order with exact SKU/image snapshot, confirmation, manual payment proof, delivered status, history and audit.');
 const start=Date.now();backup=await require('../src/services/storefront-backup').create();const info=await fs.stat(backup.file);result.dumpBytes=info.size;result.backupElapsedMs=Date.now()-start;
 await run(executable('pg_restore'),['--exit-on-error','--no-owner','--no-acl','--dbname',base+'rehearsal_restored',backup.file]);
 restorePool=new Pool({connectionString:base+'rehearsal_restored',max:2});const after=await snapshot(restorePool);
 require('node:assert/strict').deepEqual(after,before);result.checks.push('Actual storefront-backup.create() custom-format dump restored with pg_restore --exit-on-error into an empty second database.','Every public table row count and full-row SHA-256 matches; exact SKU stock/status, saved watch photo/link, customer fields, order stages, payments, history and audit all match.');
 result.tableCount=Object.keys(before.tables).length;result.rowCounts=Object.fromEntries(Object.entries(before.tables).map(([key,value])=>[key,value.count]));result.catalogueVariants=before.skuRows.length;result.orderSku=variant.sku;result.restoredOrderStatus=after.operational.orders[0].status;result.orderImagePreserved=true;result.paymentRecords=after.operational.payments.length;result.passed=true;
}
main().catch(error=>{result.passed=false;result.error=error.message;process.exitCode=1}).finally(async()=>{
 const cleanup=[];for(const [name,resource]of [['restorePool',restorePool],['sourcePool',db?.pool],['connection',connection]])if(resource)try{await resource.end();cleanup.push(name+' closed')}catch(error){cleanup.push(name+' close failed');result.passed=false;process.exitCode=1}
 if(backup)try{await backup.cleanup();cleanup.push('backup dump removed')}catch(error){cleanup.push('backup cleanup failed');result.passed=false;process.exitCode=1}
 if(started)try{await run(executable('pg_ctl'),['-D',cluster,'-m','fast','-w','stop']);started=false;cleanup.push('owned PostgreSQL server stopped')}catch(error){cleanup.push('server stop failed; cluster retained');result.passed=false;process.exitCode=1}
 if(temporary&&!started)try{const owned=contained(temporary,os.tmpdir());if(!path.basename(owned).startsWith('diamond-restore-rehearsal-'))throw Error('Unexpected owned directory');await fs.rm(owned,{recursive:true,force:true});cleanup.push('owned temporary cluster removed')}catch(error){cleanup.push('temporary cluster cleanup failed');result.passed=false;process.exitCode=1}
 result.cleanup=cleanup;result.finishedAt=new Date().toISOString();await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
