const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),tls=require('node:tls');
const {connectionOptions,certificate}=require('../src/config/postgres-connection');
const url='postgresql://synthetic:private-test-password@database.example.invalid:25060/defaultdb?sslmode=require';
const ca=tls.rootCertificates[0];

test('provider sslmode cannot replace the explicit trusted CA or disable verification',()=>{
 const options=connectionOptions({DATABASE_URL:url+'&sslrootcert=bad-file&ssl=0',DATABASE_SSL:'true',DATABASE_SSL_CA:ca});
 const client=new(require('pg').Client)(options);
 assert.equal(options.ssl.rejectUnauthorized,true);assert.equal(options.ssl.ca,ca);
 assert.equal(new URL(options.connectionString).searchParams.has('sslmode'),false);
 assert.equal(client.connectionParameters.ssl.ca,ca);assert.equal(client.connectionParameters.ssl.rejectUnauthorized,true);
});
test('existing publicly trusted PostgreSQL and local development connections remain supported',()=>{
 const secure=connectionOptions({DATABASE_URL:url,DATABASE_SSL:'true'});assert.deepEqual(secure.ssl,{rejectUnauthorized:true});
 const local=connectionOptions({DATABASE_URL:'postgresql://synthetic@127.0.0.1/test',DATABASE_SSL:'false'});assert.equal(local.ssl,undefined);
});
test('CA file and inline settings are mutually exclusive, validated and never silently ignored',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'diamond-ca-test-')),file=path.join(directory,'ca.pem');
 try{
  await fs.writeFile(file,ca);
  assert.equal(certificate({DATABASE_SSL:'true',DATABASE_SSL_CA_FILE:file}),ca);
  assert.throws(()=>certificate({DATABASE_SSL:'true',DATABASE_SSL_CA:ca,DATABASE_SSL_CA_FILE:file}),/not both/);
  assert.throws(()=>certificate({DATABASE_SSL:'false',DATABASE_SSL_CA:ca}),/requires DATABASE_SSL=true/);
  assert.throws(()=>certificate({DATABASE_SSL:'true',DATABASE_SSL_CA_FILE:path.join(directory,'missing')}),/cannot be read/);
  assert.throws(()=>certificate({DATABASE_SSL:'true',DATABASE_SSL_CA:'-----BEGIN CERTIFICATE-----\ninvalid\n-----END CERTIFICATE-----'}),/valid PEM/);
 }finally{await fs.unlink(file);await fs.rmdir(directory);}
});
test('configuration errors never expose supplied database credentials',()=>{
 for(const value of ['bad-url-with-private-password','https://synthetic:private-password@example.invalid/test']){
  assert.throws(()=>connectionOptions({DATABASE_URL:value}),error=>!error.message.includes('private-password'));
 }
});
