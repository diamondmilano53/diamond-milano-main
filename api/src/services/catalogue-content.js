const editorial=require('../../../web/src/data/watch-editorial.json');
const revisions=require('../../../web/src/data/copy-revisions.json');
const fields=require('../../../web/src/data/specification-fields.json');
const evidence=require('../../../config/catalogue-specifications.json');

const copy=new Map([
 ...Object.values(editorial).filter(row=>row.legacyOverview).map(row=>[row.legacyOverview[0],row.overview]),
 ...revisions.map(row=>[row.before,row.after]),
]);
const publicPair=pair=>copy.get(pair?.[0])||pair;

function specifications(sku, records=evidence.records) {
 const result={};
 for(const [field,record] of Object.entries(records[sku]||{})) {
  if(!Object.hasOwn(fields,field)||!['VERIFIED','NOT_APPLICABLE'].includes(record.status)
   ||typeof record.source!=='string'||!record.source.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(record.verifiedOn||''))continue;
  if(record.status==='NOT_APPLICABLE'){result[field]=['Not applicable','لا ينطبق'];continue}
  if(!Array.isArray(record.value)||record.value.length!==2||record.value.some(value=>typeof value!=='string'||!value.trim()))continue;
  const unit=typeof record.unit==='string'?record.unit.trim():'';
  result[field]=record.value.map((value,i)=>value.trim()+(unit?' '+(i===1&&unit==='mm'?'مم':unit):''));
 }
 return result;
}

function publicProduct(product) {
 const variants=product.variants.map(variant=>variant.active===false
  ? {active:false,sku:'',dial:['',''],images:[],stock:0,price:null}
  : ({...variant,specifications:specifications(variant.sku),
  ...(variant.aplus?{aplus:{...variant.aplus,description:publicPair(variant.aplus.description)}}:{})}));
 const active=variants.filter(variant=>variant.active!==false);
 const common=field=>active.length&&active.every(v=>v.specifications[field]?.[0]===active[0].specifications[field]?.[0])?active[0].specifications[field]?.[0]:null;
 return {...product,description:publicPair(product.description),variants,
  // Legacy display values are not supplier evidence. Publish only recorded facts.
  specs:{...product.specs,movement:common('movement')||null,caseSizeMm:null,strapMaterial:common('strapMaterial')||null}};
}

module.exports={publicPair,specifications,publicProduct};
