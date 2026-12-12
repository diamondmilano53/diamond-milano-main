const displayNames=require('../../../web/src/data/watch-display-names.json');
const evidence=require('../../../config/catalogue-brand-evidence.json');
const brands=new Map(evidence.rows.map(row=>[row.sku,row.brand]));
const brandNames={'diamond-milano':'Diamond Milano','time-me':'Time Me'};
function brandOf(sku,presentation={}){
 const value=Object.hasOwn(presentation,'brand')?presentation.brand:brands.get(sku);
 return Object.hasOwn(brandNames,value)?value:null;
}
function publicName(sku,name,variant={},arabic=false){
 const entry=displayNames[sku];
 if(!entry||![...entry.legacyNames,...entry.name].includes(name))return name;
 return (entry.editions?.[variant.edition?.[0]||'']||entry.name)[Number(arabic)];
}
module.exports={brandOf,brandNames,publicName,displayNames};
