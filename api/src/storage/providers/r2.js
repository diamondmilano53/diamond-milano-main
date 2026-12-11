const {createHash} = require('node:crypto');
const MediaProvider = require('../MediaProvider');

function configuration() {
  const origin = new URL(process.env.FRONTEND_URL || '');
  const secret = process.env.R2_GATEWAY_SECRET || '';
  if (origin.protocol !== 'https:' || origin.origin !== process.env.FRONTEND_URL || secret.length < 32) {
    throw Error('Configure the HTTPS storefront origin and shared R2 service secret.');
  }
  return {origin:origin.origin,secret};
}

async function gateway(route, options = {}) {
  const {origin,secret} = configuration();
  const response = await fetch(origin+'/__media/'+route, {
    ...options,headers:{Authorization:'Bearer '+secret},
    signal:AbortSignal.timeout(90000),redirect:'error',
  });
  if (!response.ok) throw Error('Image storage returned HTTP '+response.status);
  return response;
}

class R2 extends MediaProvider {
  async upload(bytes, id) {
    // Each upload owns its key, including concurrent uploads of identical images.
    const publicId = createHash('sha256').update(id).digest('hex');
    await gateway('object/media/uploads/'+publicId+'.webp',{method:'PUT',body:bytes});
    return {url:'/media/uploads/'+publicId+'.webp',public_id:publicId};
  }

  async delete(id) {
    if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Invalid upload ID.');
    await gateway('object/media/uploads/'+id+'.webp',{method:'DELETE'});
  }
}

module.exports = R2;
module.exports.configuration = configuration;
module.exports.gateway = gateway;
