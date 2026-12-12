import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import path from 'node:path';
const require=createRequire(new URL('../api/package.json',import.meta.url)),sharp=require('sharp');
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'web/public/editorial'),masters=path.join(root,'assets/campaigns');
const read=file=>readFile(path.join(root,file)),hash=bytes=>createHash('sha256').update(bytes).digest('hex'),catalog=JSON.parse(await read('web/src/data/products.json'));
await mkdir(out,{recursive:true});const sources=[],cache=new Map();
async function cutout(sku){
 if(cache.has(sku))return cache.get(sku);
 const watch=catalog.products.find(p=>p.variants.some(v=>v.sku===sku)),variant=watch.variants.find(v=>v.sku===sku),key=variant.images[0],meta=catalog.images[key],bytes=await read(meta.file);assert.equal(hash(bytes),meta.sha256);
 let png;
 if(sku==='DM-002-01')png=await read('assets/campaigns/datejust-dm00201-photo-cutout-v1.png');
 else{
  const {width,height}=await sharp(bytes).metadata(),original=await sharp(bytes).ensureAlpha().raw().toBuffer(),masked=Buffer.from(original),seen=new Uint8Array(width*height),queue=new Int32Array(width*height);let head=0,tail=0;
  function push(x,y){if(x<0||x>=width||y<0||y>=height)return;const p=y*width+x;if(seen[p])return;seen[p]=1;const i=p*4,r=original[i],g=original[i+1],b=original[i+2];if(Math.min(r,g,b)<225||Math.max(r,g,b)-Math.min(r,g,b)>28)return;queue[tail++]=p}
  for(let x=0;x<width;x++){push(x,0);push(x,height-1)}for(let y=0;y<height;y++){push(0,y);push(width-1,y)}
  while(head<tail){const p=queue[head++],x=p%width,y=Math.floor(p/width);masked[p*4+3]=0;push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)}
  const foot={'DM-003-01':{bottom:1338,left:423,right:673},'DM-001-01':{bottom:1352,left:382,right:741},'DM-001-02':{bottom:1350,left:382,right:734},'DM-001-03':{bottom:1362,left:385,right:736}}[sku];
  if(foot)for(let y=foot.bottom-28;y<height;y++)for(let x=0;x<width;x++)if(y>=foot.bottom||x<foot.left||x>foot.right)masked[(y*width+x)*4+3]=0;
  for(let i=0;i<masked.length;i+=4)if(masked[i+3]===255)assert.ok(masked[i]===original[i]&&masked[i+1]===original[i+1]&&masked[i+2]===original[i+2]);
  png=await sharp(masked,{raw:{width,height,channels:4}}).trim().png().toBuffer();
 }
 sources.push({sku,key,file:meta.file,sourceSHA256:hash(bytes),originalReferences:meta.referenceFilenames,cutoutSHA256:hash(png),alteredOpaquePixels:0});
 const record={png,sku};cache.set(sku,record);return record;
}
async function layer(record,height,cx,bottom){
 const input=await sharp(record.png).resize({height}).png().toBuffer(),m=await sharp(input).metadata(),left=Math.round(cx-m.width/2),top=bottom-height;return {input,left,top,bounds:{sku:record.sku,left,top,width:m.width,height}};
}
async function save(name,base,width,height,layers){
 for(const l of layers)assert.ok(l.left>=0&&l.top>=0&&l.left+l.bounds.width<=width&&l.top+l.bounds.height<=height,'Whole watch in '+name);
 const bytes=await sharp(base).composite(layers.map(({input,left,top})=>({input,left,top}))).png().toBuffer();await writeFile(path.join(masters,name+'.png'),bytes);
 for(const size of [width,Math.round(width/2)])await sharp(bytes).resize({width:size}).webp({quality:87,effort:6}).toFile(path.join(out,name+(size===width?'':'-'+size)+'.webp'));
 return {file:'/editorial/'+name+'.webp',small:'/editorial/'+name+'-'+Math.round(width/2)+'.webp',width,height,watches:layers.map(l=>l.bounds)};
}
const campaigns={};
for(const [audience,sku] of [['men','DM-002-01'],['women','DM-003-01']]){
 const bg=await read('assets/campaigns/model-'+audience+'-background-v1.png'),watch=await cutout(sku);
 const desktop=await save('model-'+audience+'-campaign-v1',await sharp(bg).resize(1560,1000,{fit:'cover',position:'left'}).png().toBuffer(),1560,1000,[await layer(watch,780,1260,945)]);
 const mobile=await save('model-'+audience+'-campaign-mobile-v1',await sharp(bg).resize(1080,1350,{fit:'cover',position:'left'}).png().toBuffer(),1080,1350,[await layer(watch,650,850,1280)]);
 await sharp(bg).extract({left:70,top:0,width:800,height:800}).resize(320,320).webp({quality:86}).toFile(path.join(out,'category-'+audience+'-portrait-v1.webp'));
 campaigns[audience]={sku,desktop,mobile,portrait:'/editorial/category-'+audience+'-portrait-v1.webp'};
}
const scene=await read('assets/campaigns/midnight-silver-editorial-background-v2.png'),watches=await Promise.all(['DM-001-01','DM-001-02','DM-001-03'].map(cutout));
const desktopLayers=await Promise.all(watches.map((w,i)=>layer(w,650,1350+i*410,906)));
const mobileLayers=await Promise.all(watches.map((w,i)=>layer(w,480,190+i*350,1260)));
const timeMe={
 desktop:await save('time-me-three-finishes-v1',await sharp(scene).flop().resize(2400,1000,{fit:'cover',position:'centre'}).png().toBuffer(),2400,1000,desktopLayers),
 desktopRtl:await save('time-me-three-finishes-rtl-v1',await sharp(scene).resize(2400,1000,{fit:'cover',position:'centre'}).png().toBuffer(),2400,1000,await Promise.all(watches.map((w,i)=>layer(w,650,230+i*410,906)))),
 mobile:await save('time-me-three-finishes-mobile-v1',await sharp(scene).flop().resize(1080,1500,{fit:'cover',position:'right'}).png().toBuffer(),1080,1500,mobileLayers),
 skus:watches.map(w=>w.sku)
};
const manifest={method:'Built-in generation for original model/background plates only. Existing approved exact-finish watch pixels are alpha-masked and uniformly resized without recolouring, redrawing, mirroring or changing dial/case/bracelet details. Large watches are foreground campaign products, not wrist-fit evidence.',sources,campaigns,timeMe};
await writeFile(path.join(masters,'model-campaign-manifest-v1.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({campaigns,timeMe}));
