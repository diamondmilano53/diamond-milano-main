const {test,mock}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),child=require('node:child_process');
const backup=require('../src/services/storefront-backup');

test('pg_dump receives connection credentials only through the environment and its output is cleaned',async()=>{
 const previous=process.env.DATABASE_URL;process.env.DATABASE_URL='postgresql://test:private-password@127.0.0.1:5432/test';let output;
 const stub=mock.method(child,'execFile',(executable,args,options,callback)=>{
  assert.ok(executable.endsWith('pg_dump')||executable.endsWith('pg_dump.exe'));assert.ok(!args.join(' ').includes('private-password'));
  assert.equal(options.env.PGDATABASE,'test');assert.equal(options.env.PGUSER,'test');assert.equal(options.env.PGPASSWORD,'private-password');assert.equal(options.env.PGHOST,'127.0.0.1');assert.equal(options.env.PGPORT,'5432');assert.equal(options.windowsHide,true);assert.equal(options.timeout,120000);
  output=args[args.indexOf('--file')+1];fs.writeFile(output,'PGDMP-test').then(()=>callback(null,'',''),callback);
 });
 try{const result=await backup.create();assert.match(result.filename,/^diamond-milano-.*\.dump$/);assert.equal(await fs.readFile(result.file,'utf8'),'PGDMP-test');await result.cleanup();await assert.rejects(fs.access(output));await assert.rejects(fs.access(require('node:path').dirname(output)))}
 finally{stub.mock.restore();if(previous===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=previous}
});
test('dump failures return a safe error and remove the temporary output',async()=>{
 const previous=process.env.DATABASE_URL;process.env.DATABASE_URL='postgresql://test:private-password@127.0.0.1:5432/test';let output;
 const stub=mock.method(child,'execFile',(executable,args,options,callback)=>{output=args[args.indexOf('--file')+1];fs.writeFile(output,'partial').then(()=>callback(Error('private-password connection failure')))});
 try{await assert.rejects(backup.create(),error=>error.status===503&&!error.message.includes('private-password'));await assert.rejects(fs.access(require('node:path').dirname(output)))}
 finally{stub.mock.restore();if(previous===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=previous}
});

test('managed database backups verify the same CA and remove its temporary file',async()=>{
 const names=['DATABASE_URL','DATABASE_SSL','DATABASE_SSL_CA','DATABASE_SSL_CA_FILE'],previous=Object.fromEntries(names.map(name=>[name,process.env[name]]));
 const ca=require('node:tls').rootCertificates[0];let output,certificate;
 Object.assign(process.env,{DATABASE_URL:'postgresql://synthetic:private-password@db.example.invalid:25060/defaultdb?sslmode=require',DATABASE_SSL:'true',DATABASE_SSL_CA:ca});delete process.env.DATABASE_SSL_CA_FILE;
 const stub=mock.method(child,'execFile',(executable,args,options,callback)=>{
  output=args[args.indexOf('--file')+1];certificate=options.env.PGSSLROOTCERT;
  assert.equal(options.env.PGSSLMODE,'verify-full');assert.equal(options.env.PGHOST,'db.example.invalid');assert.equal(options.env.PGPORT,'25060');
  assert.ok(!args.join(' ').includes('private-password'));
  fs.readFile(certificate,'utf8').then(value=>{assert.equal(value,ca);return fs.writeFile(output,'PGDMP-test')}).then(()=>callback(null,'',''),callback);
 });
 try{const result=await backup.create();await result.cleanup();await assert.rejects(fs.access(output));await assert.rejects(fs.access(certificate));}
 finally{stub.mock.restore();for(const name of names)if(previous[name]===undefined)delete process.env[name];else process.env[name]=previous[name];}
});
