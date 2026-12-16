import{readFile,writeFile,access}from'node:fs/promises';import path from'node:path';
const source=JSON.parse(await readFile('src/data/products.json','utf8')),keys=[];
for(const[key,image]of Object.entries(source.images)){
 const file=path.basename(image.file);if(!file.endsWith('.webp')||!/^[-a-zA-Z0-9_]+$/.test(key))continue;
 await access('public/catalogue/'+file);keys.push(key);
}
for(const product of source.products){const key='model-'+product.id;try{await access('public/editorial/'+key+'.webp');keys.push(key)}catch(error){if(error.code!=='ENOENT')throw error}}
await writeFile('src/data/webp-media-keys.json',JSON.stringify([...new Set(keys)].sort())+'\n');
