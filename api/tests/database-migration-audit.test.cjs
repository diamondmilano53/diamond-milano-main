const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite'),{audit}=require('../scripts/database-migration-audit.cjs');
const db=new PGlite();
before(async()=>{await db.exec("CREATE TABLE synthetic_orders(id SERIAL PRIMARY KEY,customer TEXT,price NUMERIC(18,3),stock INT,details JSONB,created_at TIMESTAMPTZ DEFAULT NOW()); INSERT INTO synthetic_orders(customer,price,stock,details) VALUES('PRIVATE SYNTHETIC PERSON',12.000,100,'{\"photo\":\"exact-synthetic-watch.webp\"}'); CREATE TABLE synthetic_empty(id INT PRIMARY KEY)");});
after(()=>db.close());
test('read-only audit returns counts, deterministic full-row digests, schema and sequence states without personal values',async()=>{
 const first=await audit(db),second=await audit(db);
 assert.deepEqual(first,second);assert.equal(first.tables.synthetic_orders.count,'1');assert.equal(first.tables.synthetic_empty.count,'0');assert.match(first.tables.synthetic_orders.sha256,/^[a-f0-9]{64}$/);
 assert.equal(first.sequences.find(row=>row.sequencename==='synthetic_orders_id_seq').last_value,'1');
 assert.ok(first.columns.some(row=>row.table_name==='synthetic_orders'&&row.column_name==='price'));assert.ok(first.constraints.some(row=>row.table_name==='synthetic_orders'));
 assert.ok(!JSON.stringify(first).includes('PRIVATE SYNTHETIC PERSON'));assert.ok(!JSON.stringify(first).includes('exact-synthetic-watch.webp'));
});
test('changing stock is detected without changing row count or losing the read-only transaction boundary',async()=>{
 const before=await audit(db);await db.query('UPDATE synthetic_orders SET stock=99');const after=await audit(db);
 assert.equal(before.tables.synthetic_orders.count,after.tables.synthetic_orders.count);assert.notEqual(before.tables.synthetic_orders.sha256,after.tables.synthetic_orders.sha256);
});
test('regional server timezone differences do not change restored-row digests',async()=>{
 await db.query("SET TIME ZONE 'Asia/Kuwait'");const kuwait=await audit(db);
 await db.query("SET TIME ZONE 'Asia/Singapore'");const singapore=await audit(db);
 assert.deepEqual(kuwait.tables,singapore.tables);
});
test('archive session search path does not change schema definitions',async()=>{
 await db.query('SET search_path=public');const normal=await audit(db);
 await db.query("SELECT pg_catalog.set_config('search_path','',false)");const restored=await audit(db);
 assert.deepEqual(normal.columns,restored.columns);assert.deepEqual(normal.constraints,restored.constraints);
 await db.query('SET search_path=public');
});
