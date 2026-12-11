const {test}=require('node:test'),assert=require('node:assert/strict');
const passwords=require('../src/services/passwords');
test('passwords accept any nonblank value and preserve spaces',async()=>{
 for(const value of ['x','123456','  x  ','🔒','a'.repeat(200)]){
  assert.equal(passwords.validate(value),value);
  const hash=await passwords.hash(value);assert.ok(await passwords.verify(value,hash));
  assert.equal(await passwords.verify(value+'!',hash),false);
 }
 for(const value of ['', '   ', '\t\n',null,123])assert.throws(()=>passwords.validate(value),/nonblank/i);
});
test('long passwords remain distinct after the bcrypt byte boundary',async()=>{
 const prefix='a'.repeat(72),hash=await passwords.hash(prefix+'one');
 assert.equal(await passwords.verify(prefix+'two',hash),false);
 const legacy=await require('bcryptjs').hash('Legacy password',4);
 assert.ok(await passwords.verify('Legacy password',legacy));
 assert.equal(await passwords.verify('',legacy),false);
});
