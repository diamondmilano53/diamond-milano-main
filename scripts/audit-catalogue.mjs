// Read-only source reconciliation. No Drive writes, image generation or database access.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const read=async name=>JSON.parse(await readFile(new URL(name,root),'utf8'));
const source=await read('web/src/data/products.json');
const before=await read('var/catalogue-review/seed-before.json').catch(()=>null);
const previous=await read('config/catalogue-audience-roster.json').catch(()=>({rows:[]}));
const drive=await read('config/catalogue-drive-evidence.json');
const client=await read('config/catalogue-client-audiences.json');
const men=['01','03','14','14-B','15','16','17'].map(n=>'DM-002-'+n);
const women=['04','04-B','05','05-B','06','07','08','09','10','11','12','13'].map(n=>'DM-002-'+n);
const rows=[];
for(const product of source.products)for(const [currentIndex,variant] of product.variants.entries()){
 const prior=previous.rows.find(row=>row.sku===variant.sku);
 const legacyIndex=prior?.legacyIndex??currentIndex;
 const names=new Set(variant.images.flatMap(key=>{
  const image=source.images[key];
  return image?.referenceFilenames||(image?.sourceId?[image.sourceName]:[]);
 }));
 const originals=variant.images.filter(key=>source.images[key]?.sourceId).map(key=>({key,...source.images[key]}));
 const evidence=drive.leaves.filter(leaf=>leaf.model.startsWith(product.sku)).flatMap(leaf=>leaf.files.filter(file=>names.has(file.name)).map(file=>({folderId:leaf.folderId,folder:leaf.folder,group:leaf.group,...file})));
 const decision=client.finishAssignments.find(row=>row.sku===variant.sku)||client.modelAssignments.find(row=>row.modelSku===product.sku)||client.remainingModelAssignments.find(row=>row.modelSku===product.sku&&!row.except.includes(variant.sku));
 const gender=decision?.gender||(men.includes(variant.sku)?'men':women.includes(variant.sku)?'women':'review');
 const alsoUnisex=client.alsoUnisexAssignments?.some(row=>row.modelSku===product.sku&&!row.except?.includes(variant.sku))||false;
 const approval=decision?{date:client.reviewedOn,source:decision.source||client.source,comments:decision.comments,statement:decision.statement}:undefined;
 if(variant.active!==false&&!evidence.length)throw Error('No exact source match: '+variant.sku);
 if(gender!=='review'&&!decision&&!evidence.some(e=>e.group===(gender==='men'?"Men's Datejust":"Women's Datejust")))throw Error('Fixture/source conflict: '+variant.sku);
 const old=before?.products.find(p=>p.id===product.id),oldVariant=old?.variants.find(v=>v.sku===variant.sku);
 rows.push({modelId:product.id,design:product.name,modelSku:product.sku,slug:product.slug,legacyIndex,sku:variant.sku,finish:variant.dial[0],group:variant.edition?.[0]||null,active:variant.active!==false,previousLabel:prior?.previousLabel||oldVariant?.gender||old?.category||'unknown',previousBasis:prior?.previousBasis||(oldVariant?.gender?'explicit finish':'inherited model default'),gender,alsoUnisex,status:variant.active===false?'INACTIVE':gender==='review'?'REVIEW':'CONFIRMED',approval,reason:decision?((decision.statement||'Explicit owner assignment in model-review browser comment '+decision.comments.join(', '))+'. Applied to this exact SKU in '+product.sku+'.'):gender==='review'?'No exact-SKU audience assignment in the source roster. Source photos, colour and generated wrist styling do not establish audience.':'Explicit user-approved SKU fixture, corroborated by the exact source filename in the live JustDate audience subgroup.',heroKey:variant.images[0],heroFile:source.images[variant.images[0]].file,originals:originals.map(o=>({key:o.key,file:o.file,sourceId:o.sourceId,filename:o.sourceName})),evidence});
}
await writeFile(new URL('config/catalogue-audience-roster.json',root),JSON.stringify({sourceRoot:drive.root,verifiedAt:drive.readAt,rows},null,2)+'\n');
await mkdir(new URL('output/catalogue-review/',root),{recursive:true});
const active=rows.filter(r=>r.active),cols=['design','group','sku','finish','previousLabel','previousBasis','gender','alsoUnisex','status','reason','heroFile','sourceFilenames','sourceIds','organizedFolders'];
const csv=[cols,...active.map(r=>cols.map(k=>k==='sourceFilenames'?r.evidence.map(e=>e.name).join('; '):k==='sourceIds'?r.evidence.map(e=>e.id).join('; '):k==='organizedFolders'?r.evidence.map(e=>'https://drive.google.com/drive/folders/'+e.folderId).join('; '):r[k]))].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
await writeFile(new URL('output/catalogue-review/active-sku-audit.csv',root),csv);
console.log(JSON.stringify({active:active.length,men:active.filter(r=>r.gender==='men').length,women:active.filter(r=>r.gender==='women').length,unisex:active.filter(r=>r.gender==='unisex'||r.alsoUnisex).length,review:active.filter(r=>r.gender==='review').length,sourceMatched:active.filter(r=>r.evidence.length).length}));
