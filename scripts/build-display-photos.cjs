// Display derivatives of the existing exact photographs. Originals are read-only.
const fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto');
const sharp=require('../api/node_modules/sharp');
const root=path.resolve(__dirname,'../web'),hash=b=>createHash('sha256').update(b).digest('hex');
(async()=>{
 const catalog=JSON.parse(await fs.readFile(path.join(root,'src/data/products.json'),'utf8'));
 const manifest={aliases:{},images:{}},stats={originalBytes:0,displayBytes:0,sources:0,derivatives:0};
 const names=[...new Set(Object.values(catalog.images).map(image=>path.basename(image.file)))];let cursor=0;
 async function build(){while(cursor<names.length){const name=names[cursor++],original=await fs.readFile(path.join(root,'public/catalogue',name));if(!name.endsWith('.webp'))continue;
  const meta=await sharp(original).metadata(),widths=[...new Set([480,960,1440].map(w=>Math.min(w,meta.width)))].sort((a,b)=>a-b),sizes=[];
  for(const width of widths){const {data,info}=await sharp(original).resize({width,withoutEnlargement:true}).webp({quality:83,effort:5}).toBuffer({resolveWithObject:true});const filename='view-'+hash(data).slice(0,16)+'-'+info.width+'.webp';
   await fs.writeFile(path.join(root,'public/catalogue',filename),data);sizes.push({src:'/catalogue/'+filename,width:info.width});stats.displayBytes+=data.length;stats.derivatives++;
  }
  manifest.images[name]=sizes;stats.originalBytes+=original.length;stats.sources++;
 }}
 await Promise.all([build(),build(),build(),build()]);
 for(const [key,image]of Object.entries(catalog.images))if(manifest.images[path.basename(image.file)])manifest.aliases[key]=path.basename(image.file);
 manifest.images=Object.fromEntries(Object.entries(manifest.images).sort(([a],[b])=>a.localeCompare(b)));
 await fs.writeFile(path.join(root,'src/data/display-photos.json'),JSON.stringify(manifest)+'\n');
 console.log(JSON.stringify(stats));
})().catch(e=>{console.error(e.message);process.exitCode=1});
