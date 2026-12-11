const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {gateway} = require('../src/storage/providers/r2');

const publicDir = path.join(__dirname, '../../web/public');
const rootImages = ['brand.svg', 'hero.jpg', 'hero-studio-v2.webp'];

async function publicImages() {
  const keys = [...rootImages];
  for (const dir of ['catalogue', 'editorial']) {
    for (const file of await fs.readdir(path.join(publicDir, dir), {withFileTypes:true})) {
      if (file.isFile() && /^[a-zA-Z0-9_-]+\.webp$/.test(file.name)) keys.push(dir + '/' + file.name);
    }
  }
  return keys;
}

async function sync(request = gateway) {
  const keys = await publicImages();
  const existing = new Map();
  let token;
  do {
    const page = await (await request('list'+(token?'?cursor='+encodeURIComponent(token):''))).json();
    for (const item of page.objects) existing.set(item.key,item.etag);
    token = page.cursor;
  } while (token);

  let uploaded = 0;
  for (let i=0; i<keys.length; i+=8) {
    await Promise.all(keys.slice(i, i+8).map(async key => {
      const bytes = await fs.readFile(path.join(publicDir, key));
      const md5 = createHash('md5').update(bytes).digest();
      const objectKey = 'store/' + key;
      if (existing.get(objectKey) === '"' + md5.toString('hex') + '"') return;
      await request('object/'+objectKey,{method:'PUT',body:bytes});
      uploaded++;
    }));
  }
  return {images:keys.length, uploaded};
}

module.exports = {sync, publicImages};
if (require.main === module) sync().then(console.log).catch(error => {console.error(error.message);process.exitCode=1;});
