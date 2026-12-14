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
  async archiveOriginal(bytes,id,format) {
    if(!['jpeg','png','webp'].includes(format))throw Error('Invalid original format.');
    const key=createHash('sha256').update('original:'+id).digest('hex')+'.'+format;
    try{await gateway('object/private/media-originals/'+key,{method:'PUT',body:bytes})}catch(error){await this.deleteOriginal(key).catch(()=>{});throw error}
    return {key,created:true};
  }

  async readOriginal(key) {
    originalKey(key);
    const response=await gateway('object/private/media-originals/'+key,{method:'GET'});
    if(Number(response.headers.get('Content-Length'))>4*1024*1024)throw Error('Original image is too large.');
    const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>4*1024*1024)throw Error('Original image is too large.');return bytes;
  }

  async deleteOriginal(key) {originalKey(key);await gateway('object/private/media-originals/'+key,{method:'DELETE'});}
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
function originalKey(key){if(!/^[a-f0-9]{64}\.(jpeg|png|webp)$/.test(key))throw Error('Invalid original asset.');}

module.exports = R2;
module.exports.configuration = configuration;
module.exports.gateway = gateway;
