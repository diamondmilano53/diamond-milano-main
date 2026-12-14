const {test, before, beforeEach, after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises'), os = require('node:os'), path = require('node:path');
Object.assign(process.env, {NODE_ENV:'test', DATABASE_URL:'pglite:memory'});
const db = require('../src/db');
const {migrate} = require('../scripts/migrate.cjs');
const {provision} = require('../scripts/provision-store-admins.cjs');
const passwords = require('../src/services/passwords');
const initialPasswords = {evolix:'test-one',diamondmilano:'test-two'};
const configuredEmail = 'evolixstudio@example.invalid';
const records = async () => (await db.query('SELECT id,name,email,password_hash,role,status,token_version FROM admin_users ORDER BY id')).rows;
before(() => migrate(db));
beforeEach(() => db.query('TRUNCATE admin_users RESTART IDENTITY CASCADE'));
after(() => db.pool.end());

test('production admin provisioning is atomic and preserves existing passwords on redeploy', async () => {
  await assert.rejects(provision(db, null, {evolix:'test-one',diamondmilano:'  '}));
  assert.equal((await db.query('SELECT * FROM admin_users')).rows.length,0);
  assert.equal(await provision(db, null, {evolix:'test-one',diamondmilano:'test-two'}),2);
  const original = (await db.query('SELECT email,password_hash FROM admin_users ORDER BY email')).rows;
  assert.ok(await passwords.verify('test-two',original[0].password_hash));
  assert.ok(await passwords.verify('test-one',original[1].password_hash));
  assert.equal(await provision(db, null, {}),0);
  assert.deepEqual((await db.query('SELECT email,password_hash FROM admin_users ORDER BY email')).rows,original);
});

test('configured Evolix login accepts the canonical account before a same-ID rename and preserves both accounts after redeploy', async () => {
  await provision(db, null, initialPasswords);
  await db.query("UPDATE admin_users SET status='INACTIVE',token_version=7 WHERE role='SUPER_ADMIN'");
  const original = await records(), evolix = original.find(user=>user.role==='SUPER_ADMIN'), owner = original.find(user=>user.role==='ADMIN');
  assert.equal(await provision(db, null, {}, '  EVOLIXSTUDIO@EXAMPLE.INVALID  '),0);
  assert.deepEqual(await records(),original);
  await db.query('UPDATE admin_users SET email=$2 WHERE id=$1',[evolix.id,configuredEmail]);
  const renamed = await records();
  assert.equal(await provision(db, null, {}, configuredEmail),0);
  assert.equal(await provision(db, null, {}, configuredEmail),0);
  assert.deepEqual(await records(),renamed);
  const current = renamed.find(user=>user.id===evolix.id);
  assert.equal(current.email,configuredEmail);
  for(const key of ['id','password_hash','role','status','token_version'])assert.equal(current[key],evolix[key]);
  assert.deepEqual(renamed.find(user=>user.id===owner.id),owner);
  assert.ok(await passwords.verify(initialPasswords.evolix,current.password_hash));
});

test('fresh provisioning writes the normalized configured login in its private access note', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(),'diamond-provision-test-'));
  const accessFile = path.join(directory,'private-access.txt');
  try {
    assert.equal(await provision(db, accessFile, undefined, ' EVOLIXSTUDIO@EXAMPLE.INVALID '),2);
    const users = await records(), note = await fs.readFile(accessFile,'utf8');
    assert.equal(users.find(user=>user.role==='SUPER_ADMIN').email,configuredEmail);
    assert.equal(users.find(user=>user.role==='ADMIN').email,'diamondmilano@owners.diamond-milano.local');
    assert.ok(note.includes('Username: '+configuredEmail+'\n'));
    assert.ok(!note.includes('Username: evolix\n'));
    assert.equal(await provision(db, accessFile, {}, configuredEmail),0);
    assert.deepEqual(await records(),users);
    assert.equal(await fs.readFile(accessFile,'utf8'),note);
  } finally {
    await fs.unlink(accessFile).catch(error=>{if(error.code!=='ENOENT')throw error});
    await fs.rmdir(directory);
  }
});

test('canonical and configured Evolix identities present together are rejected without changing accounts', async () => {
  await provision(db, null, initialPasswords);
  const existing = (await records()).find(user=>user.role==='SUPER_ADMIN');
  await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Conflicting account',$1,$2,'SUPER_ADMIN')",[configuredEmail,existing.password_hash]);
  const original = await records();
  await assert.rejects(provision(db, null, {}, configuredEmail),/Conflicting main administrator identities/);
  assert.deepEqual(await records(),original);
});

test('a configured or canonical identity with the wrong role fails atomically', async () => {
  const hash = await passwords.hash('isolated-existing-password');
  for(const email of [configuredEmail,'evolix@owners.diamond-milano.local']){
    await db.query('TRUNCATE admin_users RESTART IDENTITY CASCADE');
    await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Existing staff',$1,$2,'CATALOG_MANAGER')",[email,hash]);
    const original = await records();
    await assert.rejects(provision(db, null, initialPasswords, configuredEmail),/conflicting access/);
    assert.deepEqual(await records(),original);
  }
});

test('an unrelated existing Super Admin is never replaced by configured provisioning', async () => {
  await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Existing administrator','other@example.invalid',$1,'SUPER_ADMIN')",[await passwords.hash('isolated-existing-password')]);
  const original = await records();
  await assert.rejects(provision(db, null, initialPasswords, configuredEmail),/existing main administrator needs review/);
  assert.deepEqual(await records(),original);
});

test('a later owner-role conflict rolls back creation of a configured Evolix account', async () => {
  await db.query("INSERT INTO admin_users(name,email,password_hash,role) VALUES('Conflicting owner','diamondmilano@owners.diamond-milano.local',$1,'CATALOG_MANAGER')",[await passwords.hash('isolated-existing-password')]);
  const original = await records();
  await assert.rejects(provision(db, null, initialPasswords, configuredEmail),/conflicting access/);
  assert.deepEqual(await records(),original);
});

test('invalid configured Evolix logins are rejected before any accounts are created', async () => {
  for(const value of ['', '   ', 'not-an-email', 'name@host', 'invalid address@example.invalid', null, 42, 'a'.repeat(250)+'@example.invalid']){
    await assert.rejects(provision(db, null, initialPasswords, value),/EVOLIX_ADMIN_LOGIN_EMAIL must be a valid email address/);
    assert.deepEqual(await records(),[]);
  }
});
