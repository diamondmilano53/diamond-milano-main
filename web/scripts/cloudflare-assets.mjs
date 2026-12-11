import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

// Keep the storefront's existing /media links when the image bytes move to R2.
const catalog = JSON.parse(await readFile('src/data/products.json', 'utf8'));
const aliases = {};
for (const [key, image] of Object.entries(catalog.images)) {
  const file = 'catalogue/' + path.basename(image.file);
  await readFile('public/' + file);
  aliases['/media/' + key] = file;
}
for (const product of catalog.products) {
  const key = 'model-' + product.id;
  const file = 'editorial/' + key + '.webp';
  try { await readFile('public/' + file); }
  catch (error) { if (error.code === 'ENOENT') continue; throw error; }
  aliases['/media/' + key] = file;
}
await writeFile('.open-next/media-aliases.json', JSON.stringify(aliases));
await writeFile('.open-next/assets/.assetsignore', '/catalogue/**\n/editorial/**\n/hero.jpg\n/hero-studio-v2.webp\n/brand.svg\n');
