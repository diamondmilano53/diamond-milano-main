const {test,mock} = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const R2 = require('../src/storage/providers/r2');

test('R2 uploads and cleanup authenticate to the storefront service and restrict image keys', async () => {
  Object.assign(process.env, {
    FRONTEND_URL:'https://store.example.invalid',R2_GATEWAY_SECRET:'a'.repeat(48),
  });
  const requests=[];
  mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url,options});return new Response(null,{status:204});});
  const body = Buffer.from('verified test image');
  try {
    const image=await new R2().upload(body,'upload-id');
    const id=createHash('sha256').update('upload-id').digest('hex');
    assert.equal(image.public_id,id);
    assert.equal(image.url,'/media/uploads/'+id+'.webp');
    assert.equal(requests[0].url,'https://store.example.invalid/__media/object/media/uploads/'+id+'.webp');
    assert.equal(requests[0].options.headers.Authorization,'Bearer '+'a'.repeat(48));
    assert.equal(requests[0].options.redirect,'error');
    await new R2().delete(id);
    assert.equal(requests[1].options.method,'DELETE');
    await assert.rejects(new R2().delete('../private'));
    assert.equal(requests.length,2);
  } finally {mock.restoreAll();}
});

test('R2 source originals use private authenticated keys and reject untrusted key paths',async()=>{
 Object.assign(process.env,{FRONTEND_URL:'https://store.example.invalid',R2_GATEWAY_SECRET:'a'.repeat(48)});const requests=[],body=Buffer.from('verified source bytes');
 mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url,options});return options.method==='GET'?new Response(body,{headers:{'Content-Length':String(body.length)}}):new Response(null,{status:204})});
 try{
  const provider=new R2(),saved=await provider.archiveOriginal(body,'fixture-source','png'),key=createHash('sha256').update('original:fixture-source').digest('hex')+'.png';assert.equal(saved.key,key);assert.equal(requests[0].url,'https://store.example.invalid/__media/object/private/media-originals/'+key);assert.equal(requests[0].options.headers.Authorization,'Bearer '+'a'.repeat(48));assert.deepEqual(await provider.readOriginal(key),body);assert.equal(requests[1].options.method,'GET');await provider.deleteOriginal(key);assert.equal(requests[2].options.method,'DELETE');
  for(const value of ['../secret.png','a'.repeat(64)+'.svg','a'.repeat(64)+'.png?private=1']){await assert.rejects(provider.readOriginal(value));await assert.rejects(provider.deleteOriginal(value))}assert.equal(requests.length,3);
 }finally{mock.restoreAll()}
});
