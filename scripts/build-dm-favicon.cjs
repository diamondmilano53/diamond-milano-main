const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const sharp = require('../web/node_modules/sharp');

async function main() {
  const publicDir = path.resolve(__dirname, '../web/public');
  const source = fs.readFileSync(path.join(publicDir, 'brand.svg'), 'utf8');
  const mark = source.match(/<g class="dm-monogram"[\s\S]*?<\/g>/)?.[0];
  const green = source.match(/color="([^"]+)"/)?.[1];
  assert.ok(mark && green, 'The official SVG must contain its monogram and colour.');
  assert.equal([...mark.matchAll(/<path\b/g)].length, 5);
  // Frame the original five paths. Do not redraw or stretch the brand mark.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="50 35.5 48 48" color="${green}"><rect x="50" y="35.5" width="48" height="48" rx="6" fill="#f7f4ee"/><g fill="none" stroke="currentColor" stroke-linejoin="miter" stroke-linecap="square">${mark}</g></svg>`;
  const sizes = [16, 32, 48, 96];
  const frames = await Promise.all(sizes.map(size => sharp(Buffer.from(svg), {density: 288})
    .resize(size, size).png({compressionLevel: 9}).toBuffer()));
  const directory = Buffer.alloc(6 + 16 * sizes.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  for (let index = 0; index < sizes.length; index++) {
    const entry = 6 + 16 * index;
    directory[entry] = sizes[index];
    directory[entry + 1] = sizes[index];
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(frames[index].length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += frames[index].length;
  }
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), Buffer.concat([directory, ...frames]));
  fs.writeFileSync(path.join(publicDir, 'favicon-96.png'), frames.at(-1));
  console.log('Built the official DM favicon: 16/32/48/96px ICO and 96px PNG.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
