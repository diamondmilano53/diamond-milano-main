const {createHash} = require('node:crypto');
const {S3Client, PutObjectCommand, DeleteObjectCommand} = require('@aws-sdk/client-s3');
const MediaProvider = require('../MediaProvider');

function connection() {
  const {R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY} = process.env;
  if (!/^[a-f0-9]{32}$/.test(R2_ACCOUNT_ID || '') || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw Error('Configure the R2 account, bucket and bucket-scoped credentials.');
  }
  return {
    bucket: R2_BUCKET,
    client: new S3Client({
      region: 'auto',
      endpoint: 'https://' + R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
      forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY},
    }),
  };
}

class R2 extends MediaProvider {
  async upload(bytes, id) {
    const {client, bucket} = connection();
    // Each upload owns its key, including concurrent uploads of identical images.
    const publicId = createHash('sha256').update(id).digest('hex');
    const key = 'media/uploads/' + publicId + '.webp';
    await client.send(new PutObjectCommand({Bucket: bucket, Key: key, Body: bytes, ContentType: 'image/webp'}));
    return {url: '/' + key, public_id: publicId};
  }

  async delete(id) {
    if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Invalid upload ID.');
    const {client, bucket} = connection();
    await client.send(new DeleteObjectCommand({Bucket: bucket, Key: 'media/uploads/' + id + '.webp'}));
  }
}

module.exports = R2;
module.exports.connection = connection;
