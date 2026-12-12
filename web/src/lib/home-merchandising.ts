import {emptyFilters,filteredFinishes} from './filters';
import {firstFinish,type Catalog,type Finish,type Pair,type Watch} from './catalogue';

export const shortcutChoices:{key:string;label:Pair;filter:Record<string,string>;sku:string}[]=[
  {key:'men',label:['Men','رجال'],filter:{gender:'men'},sku:'DM-002-01'},
  {key:'women',label:['Women','نساء'],filter:{gender:'women'},sku:'DM-003-01'},
  {key:'classic',label:['Classic','كلاسيكية'],filter:{category:'Classic'},sku:'DM-010-01'},
  {key:'sport',label:['Sport','رياضية'],filter:{category:'Sport'},sku:'DM-001-02'},
  {key:'gold',label:['Gold-tone','بلون ذهبي'],filter:{category:'Gold'},sku:'DM-007-01'},
  {key:'gifts',label:['Gifts','هدايا'],filter:{edit:'gifts'},sku:'DM-004-01'},
];

export function shoppingShortcuts(catalog:Catalog) {
  return shortcutChoices.flatMap(choice=>{
    const rows=filteredFinishes(catalog.products,{...emptyFilters,...choice.filter});
    if(!rows.length)return [];
    return [{...choice,row:rows.find(row=>row.variant.sku===choice.sku)||rows[0],count:rows.length,href:'/collection?'+new URLSearchParams(choice.filter)}];
  });
}

export function featuredFinishes(products:Watch[]):Finish[] {
  return products.filter(p=>p.published!==false&&p.featured&&p.variants.some(v=>v.active!==false)).slice(0,8).map(watch=>{
    const index=firstFinish(watch);return {watch,index,variant:watch.variants[index]};
  });
}

export function collectionFeatures(catalog:Catalog) {
  const choices=[
    {collection:'Everyday Icons',sku:'DM-007-01',source:'aplus-r08-v08',image:'/catalogue/aplus-r08-v08.webp',width:1024,height:1536,tone:'ivory',title:['A signature for every day.','بصمة لكل يوم.'],cta:['Explore the collection','استكشف المجموعة']},
    {collection:'Sculptural Forms',sku:'DM-003-01',source:'aplus-r04-v02',image:'/catalogue/aplus-r04-v02.webp',width:1122,height:1402,tone:'green',title:['A different shape of time.','شكل مختلف للوقت.'],cta:['Discover the edit','اكتشف المختارات']},
  ];
  return choices.flatMap(choice=>{
    const row=filteredFinishes(catalog.products,{...emptyFilters,collection:choice.collection}).find(row=>row.variant.sku===choice.sku&&row.variant.images.includes(choice.source));
    return row?[{...choice,row,href:'/collection?collection='+encodeURIComponent(choice.collection)}]:[];
  });
}

export function actualPriceBands(products:Watch[]) {
  const priced=products.filter(p=>p.published!==false).flatMap(p=>p.variants.filter(v=>v.active!==false&&v.price!=null&&String(v.price).trim()!==''&&Number.isFinite(Number(v.price))&&Number(v.price)>=0).map(v=>Math.round(Number(v.price)*1000)));
  const unique=[...new Set(priced)].sort((a,b)=>a-b);
  if(priced.length<4||unique.length<2)return [];
  const size=Math.ceil(unique.length/3),bands=[];
  for(let index=0;index<unique.length;index+=size){
    const min=unique[index],max=unique[Math.min(index+size-1,unique.length-1)];
    bands.push({min:(min/1000).toFixed(3),max:(max/1000).toFixed(3),count:priced.filter(value=>value>=min&&value<=max).length});
  }
  return bands;
}
