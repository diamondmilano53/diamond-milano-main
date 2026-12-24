require('../src/config/env').validate();
const db = require('../src/db');
const {migrate} = require('./migrate.cjs');
const {importCatalogue} = require('./import-diamond.cjs');
const {provision} = require('./provision-store-admins.cjs');
const {sync} = require('./sync-store-images.cjs');

async function start() {
  const assets = await sync();
  console.log('Store images ready:', assets.images, 'total,', assets.uploaded, 'uploaded.');
  const lock = await db.pool.connect();
  try {
    await lock.query('SELECT pg_advisory_lock(5091003)');
    await migrate(db);
    await importCatalogue();
    await provision(db, null, {
      evolix: process.env.INITIAL_EVOLIX_PASSWORD,
      diamondmilano: process.env.INITIAL_MILANO_PASSWORD,
    }, process.env.EVOLIX_ADMIN_LOGIN_EMAIL || undefined);
  } finally {
    try { await lock.query('SELECT pg_advisory_unlock(5091003)'); }
    finally { lock.release(); }
  }
  if(require('../src/services/storefront-publication').enabled()){
    try{await require('../src/services/storefront-publication').publish();console.log('Public storefront catalogue published.');}
    catch{console.error('Public storefront update pending; retaining the last published catalogue.');}
  }
  require('../src/server');
}

start().catch(async error => {
  console.error('Store startup failed:', error.code || error.name, error.message.replace(/\w+:\/\/\S+/g, '[redacted URL]'));
  await db.pool.end();
  process.exitCode = 1;
});
