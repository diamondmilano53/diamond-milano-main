const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {PutObjectCommand} = require('@aws-sdk/client-s3');
const {connection} = require('../src/storage/providers/r2');

test('R2 uploads send a single checksum with the current AWS SDK', async () => {
  Object.assign(process.env, {
    R2_ACCOUNT_ID:'a'.repeat(32),R2_BUCKET:'test-images',
    R2_ACCESS_KEY_ID:'test-access-key',R2_SECRET_ACCESS_KEY:'test-secret-key',
  });
  const {client,bucket} = connection();
  let request;
  client.config.requestHandler = {async handle(input) {
    request = input;
    return {response:{statusCode:200,headers:{etag:'"image-etag"'},body:new Uint8Array()}};
  }};
  const body = Buffer.from('verified test image');
  const md5 = createHash('md5').update(body).digest('base64');
  try {
    await client.send(new PutObjectCommand({Bucket:bucket,Key:'store/image.webp',Body:body,ContentMD5:md5}));
    assert.equal(request.headers['content-md5'],md5);
    assert.deepEqual(Object.keys(request.headers).filter(key => /^x-amz-checksum-/i.test(key)),[]);
    assert.equal(request.hostname,'a'.repeat(32)+'.r2.cloudflarestorage.com');
  } finally {client.destroy();}
});
