import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import path from 'node:path';
const require=createRequire(new URL('../api/package.json',import.meta.url)),sharp=require('sharp');
const root=path.resolve(import.meta.dirname,'..');
const catalog=JSON.parse(await readFile(path.join(root,'web/src/data/products.json'),'utf8'));
const variant=catalog.products.find(p=>p.sku==='DM-002').variants.find(v=>v.sku==='DM-002-01');
if(!variant.images.includes('86'))throw Error('The exact source assignment changed; review the campaign before building.');
const sourceKey='aplus-r03-v02';
if(!variant.images.includes(sourceKey)||!catalog.images[sourceKey].referenceHashes.includes(catalog.images['86'].sha256))throw Error('Approved studio artwork must match this exact finish.');
const source=path.join(root,catalog.images[sourceKey].file),sourceBytes=await readFile(source);
const master=path.join(root,'assets/campaigns'),output=path.join(root,'web/public/editorial');
await mkdir(master,{recursive:true});await mkdir(output,{recursive:true});
const backgroundInputs={desktop:path.join(master,'forest-green-landscape-v1.png'),mobile:path.join(master,'forest-green-portrait-v1.png')};
if(createHash('sha256').update(sourceBytes).digest('hex')!==catalog.images[sourceKey].sha256)throw Error('The approved studio artwork changed; review it before rebuilding.');
const metadata=await sharp(sourceBytes).metadata(),width=metadata.width,height=metadata.height;
// Remove only the white background connected to the outside; never recolour or redraw the approved watch.
const original=await sharp(sourceBytes).ensureAlpha().raw().toBuffer(),masked=Buffer.from(original);
const visited=new Uint8Array(width*height),queue=new Int32Array(width*height);
let head=0,tail=0;
function push(x,y){if(x<0||x>=width||y<0||y>=height)return;const pixel=y*width+x;if(visited[pixel])return;visited[pixel]=1;const i=pixel*4,r=original[i],g=original[i+1],b=original[i+2];if(Math.min(r,g,b)<225||Math.max(r,g,b)-Math.min(r,g,b)>28)return;queue[tail++]=pixel;}
for(let x=0;x<width;x++){push(x,0);push(x,height-1);}
for(let y=0;y<height;y++){push(0,y);push(width-1,y);}
while(head<tail){const pixel=queue[head++],x=pixel%width,y=Math.floor(pixel/width);masked[pixel*4+3]=0;push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1);}
let opaquePixels=0,mismatches=0;
for(let i=0;i<masked.length;i+=4)if(masked[i+3]===255){opaquePixels++;if(masked[i]!==original[i]||masked[i+1]!==original[i+1]||masked[i+2]!==original[i+2])mismatches++}
if(mismatches)throw Error('Watch pixels changed during alpha masking.');
// Discard the existing floor shadow beneath the approved artwork; the scene has its own contact shadow.
for(let y=1334;y<height;y++)for(let x=0;x<width;x++)if(y>1357||x<399||x>686)masked[(y*width+x)*4+3]=0;
const cutout=await sharp(masked,{raw:{width,height,channels:4}}).trim().png().toBuffer();
await writeFile(path.join(master,'datejust-dm00201-photo-cutout-v1.png'),cutout);
const cutMeta=await sharp(cutout).metadata();
const review=await sharp({create:{width:1100,height:1450,channels:3,background:'#17382a'}}).composite([{input:await sharp(cutout).resize({height:1320}).toBuffer(),gravity:'centre'}]).jpeg({quality:92}).toBuffer();
await writeFile(path.join(root,'var/titan-redesign/cutout-review.jpg'),review);

async function compose({name,w,h,watchHeight,cx,bottom,background,flipBackground=false}) {
 const watch=await sharp(cutout).resize({height:watchHeight}).png().toBuffer(),watchWidth=Math.round(cutMeta.width*watchHeight/cutMeta.height);
 const left=Math.round(cx-watchWidth/2),top=bottom-watchHeight;
 const plate=await sharp(background).resize(w,h,{fit:'cover',position:'centre'}).flop(flipBackground).png().toBuffer();
 const shadow=Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><defs><filter id="s"><feGaussianBlur stdDeviation="${w*.007}"/></filter></defs><ellipse cx="${cx}" cy="${bottom-8}" rx="${watchWidth*.48}" ry="${Math.max(14,h*.014)}" fill="#000" opacity=".34" filter="url(#s)"/></svg>`);
 const composite=await sharp(plate).composite([{input:shadow},{input:watch,left,top}]).png().toBuffer();
 await writeFile(path.join(master,name+'.png'),composite);
 for(const size of [w,Math.round(w/2)])await sharp(composite).resize({width:size}).webp({quality:88,effort:6}).toFile(path.join(output,name+(size===w?'':'-'+size)+'.webp'));
 return {file:'/editorial/'+name+'.webp',small:'/editorial/'+name+'-'+Math.round(w/2)+'.webp',width:w,height:h,watchBounds:{left,top,width:watchWidth,height:watchHeight}};
}
const desktop=await compose({name:'datejust-dm00201-campaign-desktop-v1',w:2400,h:1000,watchHeight:864,cx:1830,bottom:944,background:backgroundInputs.desktop});
const desktopRtl=await compose({name:'datejust-dm00201-campaign-desktop-rtl-v1',w:2400,h:1000,watchHeight:864,cx:570,bottom:944,background:backgroundInputs.desktop,flipBackground:true});
const mobile=await compose({name:'datejust-dm00201-campaign-mobile-v1',w:1080,h:1350,watchHeight:690,cx:540,bottom:1295,background:backgroundInputs.mobile});
const editorial=await compose({name:'datejust-dm00201-editorial-v1',w:2400,h:1200,watchHeight:1008,cx:610,bottom:1136,background:backgroundInputs.desktop,flipBackground:true});
const manifest={sku:variant.sku,finish:variant.dial,sourceKey,sourceFile:catalog.images[sourceKey].file,sourceFilename:catalog.images[sourceKey].sourceName,originalReference:catalog.images['86'].sourceName,sourceFileSHA256:createHash('sha256').update(sourceBytes).digest('hex'),method:'Built-in image generation for empty environments only; Sharp alpha-mask and uniform resampling of the approved exact-finish studio artwork. No new watch redraw, rotation, relabelling, perspective warp, wrist, caseback or packaging.',opaqueSourcePixels:opaquePixels,alteredOpaquePixels:mismatches,reviewStatus:'PREVIEW_COMPOSITE; approved studio artwork retained, no new product rendering',productionNeeds:'A clear unwrapped front photograph and a genuine wrist photograph of DM-002-01 would improve the campaign. These compositions are not new product viewing angles.',assets:{desktop,desktopRtl,mobile,editorial}};
await writeFile(path.join(master,'datejust-dm00201-manifest-v1.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({assets:manifest.assets,opaquePixels,alteredOpaquePixels:mismatches}));
