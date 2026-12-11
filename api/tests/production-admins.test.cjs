const {test, after} = require('node:test');
const assert = require('node:assert/strict');
Object.assign(process.env, {NODE_ENV:'test', DATABASE_URL:'pglite:memory'});
const db = require('../src/db');
const {migrate} = require('../scripts/migrate.cjs');
const {provision} = require('../scripts/provision-store-admins.cjs');
const passwords = require('../src/services/passwords');
after(() => db.pool.end());

test('production admin provisioning is atomic and preserves existing passwords on redeploy', async () => {
  await migrate(db);
  await assert.rejects(provision(db, null, {evolix:'test-one',diamondmilano:'  '}));
  assert.equal((await db.query('SELECT * FROM admin_users')).rows.length,0);
  assert.equal(await provision(db, null, {evolix:'test-one',diamondmilano:'test-two'}),2);
  const original = (await db.query('SELECT email,password_hash FROM admin_users ORDER BY email')).rows;
  assert.ok(await passwords.verify('test-two',original[0].password_hash));
  assert.ok(await passwords.verify('test-one',original[1].password_hash));
  assert.equal(await provision(db, null, {}),0);
  assert.deepEqual((await db.query('SELECT email,password_hash FROM admin_users ORDER BY email')).rows,original);
});
