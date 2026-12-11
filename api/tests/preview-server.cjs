const crypto=require('node:crypto');
Object.assign(process.env,{NODE_ENV:'test',ECOMMERCE_CONFIG_ACK:'true',STOREFRONT_ENABLED:'true',DATABASE_URL:'pglite:memory',ADMIN_JWT_SECRET:crypto.randomBytes(40).toString('hex'),CUSTOMER_JWT_SECRET:crypto.randomBytes(40).toString('hex'),ORDER_TRACKING_SECRET:crypto.randomBytes(40).toString('hex'),MEDIA_PROVIDER:'local',PAYMENT_PROVIDER:'mock',PAYMENT_MODE:'test',STORE_CURRENCY:'KWD',CURRENCY_DECIMALS:'3',ORDER_PREFIX:'TEST-',PUBLIC_API_URL:'http://127.0.0.1:'+process.env.PORT});
const db=require('../src/db');
(async()=>{
 await require('../scripts/migrate.cjs').migrate(db);
 await require('../scripts/import-diamond.cjs').importCatalogue();
 for(const [name,username,role] of [['Evolix Admin','test-owner','SUPER_ADMIN'],['Diamond Milano Admin','browser-owner','ADMIN']])await db.query('INSERT INTO admin_users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',[name,username+'@owners.diamond-milano.local',await require('../src/services/passwords').hash(username==='test-owner'?'Owner-test-password-2026!':'Browser-staff-password!'),role]);
 const server=require('../src/app').listen(Number(process.env.PORT),'127.0.0.1',()=>console.log('Isolated preview backend ready'));
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{await db.pool.end();process.exit(0)}));
})().catch(error=>{console.error(error.message);process.exit(1)});
