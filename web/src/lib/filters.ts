import {brandLabel,genderOf,matchesAudience,productTitle,modelSearchNames,specificationValue,type Watch,type Variant,type Finish} from './catalogue';
export type Filters={q:string;gender:string;brand:string;collection:string;category:string;movement:string;colour:string;strap:string;material:string;size:string;availability:string;min:string;max:string;edit:string;sort:string};
export const emptyFilters:Filters={q:'',gender:'',brand:'',collection:'',category:'',movement:'',colour:'',strap:'',material:'',size:'',availability:'',min:'',max:'',edit:'',sort:'featured'};
// Model browsing follows canonical product identities, independent of edition,
// audience or finish. All filtered variants remain selectable within that card.
export function groupModels(rows:Finish[]):Finish[][] {
  const groups=new Map<string,Finish[]>();
  for(const row of rows){
    const group=groups.get(row.watch.id);
    if(group)group.push(row);else groups.set(row.watch.id,[row]);
  }
  return [...groups.values()];
}
export function shoppingFilters(filters:Filters) {
  const result={...filters};
  for(const key of ['movement','material','size','strap'] as const)if(/^(unconfirmed|unknown|review|to confirm|confirm with store|material to confirm|size to confirm)$/i.test(result[key].trim()))result[key]='';
  if(result.gender==='review')result.gender='';
  if(!['','in-stock','out-of-stock'].includes(result.availability))result.availability='';
  return result;
}
const colours=['Black','Blue','Green','Pink','Red','White','Ivory','Grey','Brown','Champagne','Purple','Gold','Silver','Yellow'];
const audienceWords:Record<string,string>={men:'men',mens:'men',"men's":'men',man:'men',male:'men',women:'women',womens:'women',"women's":'women',woman:'women',female:'women',ladies:'women',unisex:'unisex',رجال:'men',رجالي:'men',رجالية:'men',للرجال:'men',نساء:'women',نسائي:'women',نسائية:'women',للنساء:'women',للجنسين:'unisex',للجميع:'unisex'};
const shoppingWords=new Set(['watch','watches','in','kuwait','ساعة','ساعه','ساعات','في','الكويت']);
export function searchAudience(query:string, selected='') {
  const tokens=query.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[\u064b-\u065f\u0670\u0640]/g,'').split(/[^\p{L}\p{N}'-]+/u).filter(Boolean);
  const audiences=[...new Set(tokens.map(word=>audienceWords[word]).filter(Boolean))];
  const requested=[...new Set([...audiences,selected].filter(Boolean))];
  const audience=audiences[0]||selected;
  const combined=requested.length===2&&requested.includes('unisex')&&(requested.includes('men')||requested.includes('women'));
  return {audience,additionalAudience:combined?requested.find(value=>value!==audience):undefined,terms:tokens.filter(word=>!audienceWords[word]&&!shoppingWords.has(word)),conflict:requested.length>1&&!combined};
}
export function hasPricedResults(products:Watch[], f:Filters) {
  return filteredFinishes(products,{...f,min:'',max:'',sort:'featured'},true).some(row=>row.variant.price!=null);
}
export function dialColour(watch:Watch,variant:Variant) {
  if (variant.dialColour) return variant.dialColour;
  if (watch.id==='timeme') return 'Black';
  const label=variant.dial[0].split('·').at(-1)?.split('&').at(-1)?.toLowerCase()||'';
  return colours.find(c=>label.includes(c.toLowerCase())||(c==='Grey'&&/charcoal|gray/.test(label))||(c==='Blue'&&/navy|midnight/.test(label))||(c==='Pink'&&/blush/.test(label)))||'Other';
}

export function searchIntent(f:Pick<Filters,'q'|'gender'|'brand'>) {
  const brandWords=/\btime[\s-]+me\b|تايم\s+مي/iu.test(f.q)?'time-me':/\bdiamond[\s-]+milano\b|دايموند\s+ميلانو/iu.test(f.q)?'diamond-milano':'';
  const q=f.q.replace(/\btime[\s-]+me\b|تايم\s+مي|\bdiamond[\s-]+milano\b|دايموند\s+ميلانو/giu,' ');
  const result=searchAudience(q,f.gender);
  return {...result,brand:brandWords||f.brand,conflict:result.conflict||Boolean(f.brand&&brandWords&&f.brand!==brandWords)};
}
export function filteredFinishes(products:Watch[], f:Filters, ignorePrice=false): Finish[] {
  const {terms,audience,additionalAudience,brand,conflict}=searchIntent(f);
  if(conflict) return [];
  // A stale price URL must not hide an entirely unpriced selection.
  const usePrice=!ignorePrice&&Boolean(f.min||f.max)&&hasPricedResults(products,f);
  const rows:Finish[]=[];
  for(const watch of products) {
    const {specs}=watch;
    if(watch.published===false || (f.collection && watch.collection!==f.collection)
      || (f.category && !watch.styleCategories.includes(f.category))
      || ((f.edit==='bestsellers'||f.edit==='gifts')&&!watch.featured) || (f.edit==='new'&&!watch.isNew)) continue;
    watch.variants.forEach((variant,index)=>{
      const gender=genderOf(watch,variant);
      if((f.movement&&specificationValue(variant,'movement')!==f.movement)
        ||(f.strap&&specs.bandStyle!==f.strap&&specificationValue(variant,'strapMaterial')!==f.strap)
        ||(f.material&&specificationValue(variant,'strapMaterial')!==f.material)
        ||(f.size&&specificationValue(variant,'caseDimensions')!==f.size))return;
      const outOfStock=variant.stock===0||watch.stockStatus==='OUT_OF_STOCK';
      const inStock=!outOfStock&&(variant.stock!=null?variant.stock>0:watch.stockStatus==='IN_STOCK');
      if(variant.active===false || (f.availability==='in-stock'&&!inStock) || (f.availability==='out-of-stock'&&!outOfStock) || (audience&&!matchesAudience(watch,variant,audience)) || (additionalAudience&&!matchesAudience(watch,variant,additionalAudience)) || (brand&&variant.brand!==brand)
        || (f.colour&&dialColour(watch,variant)!==f.colour)
        || (f.category==='Gold'&&!/gold/i.test(variant.dial[0]))
        || (usePrice&&(variant.price==null || (f.min&&Number(variant.price)<Number(f.min)) || (f.max&&Number(variant.price)>Number(f.max))))) return;
      const text=[productTitle(watch,variant),productTitle(watch,variant,true),...modelSearchNames(watch,variant),watch.sku,variant.sku,...variant.dial,...(variant.edition||[]),brandLabel(variant),gender].join(' ').toLowerCase();
      if(terms.every(term=>/^dm-\d{3}-\d{2}(?:-[a-z])?$/i.test(term)?variant.sku.toLowerCase()===term:text.includes(term))) rows.push({watch,variant,index});
    });
  }
  const sort=f.sort.startsWith('price')&&!hasPricedResults(products,f)?'featured':f.sort;
  return rows.sort((a,b)=>{
    if(sort==='name') return productTitle(a.watch,a.variant).localeCompare(productTitle(b.watch,b.variant))||a.variant.dial[0].localeCompare(b.variant.dial[0]);
    if(sort==='newest') return Number(Boolean(b.watch.isNew))-Number(Boolean(a.watch.isNew))||(b.watch.nativeId??0)-(a.watch.nativeId??0);
    if(sort.startsWith('price')){
      const x=a.variant.price,y=b.variant.price;
      if(x==null||y==null) return Number(x==null)-Number(y==null);
      return (Number(x)-Number(y))*(sort==='price-asc'?1:-1);
    }
    return Number(Boolean(b.watch.featured))-Number(Boolean(a.watch.featured));
  });
}
