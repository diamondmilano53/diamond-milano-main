import {genderOf,type Watch,type Variant,type Finish} from './catalogue';
export type Filters={q:string;gender:string;collection:string;category:string;movement:string;colour:string;strap:string;material:string;size:string;min:string;max:string;edit:string;sort:string};
export const emptyFilters:Filters={q:'',gender:'',collection:'',category:'',movement:'',colour:'',strap:'',material:'',size:'',min:'',max:'',edit:'',sort:'featured'};
const colours=['Black','Blue','Green','Pink','Red','White','Ivory','Grey','Brown','Champagne','Purple','Gold','Silver','Yellow'];
export function dialColour(watch:Watch,variant:Variant) {
  if (variant.dialColour) return variant.dialColour;
  if (watch.id==='timeme') return 'Black';
  const label=variant.dial[0].split('·').at(-1)?.split('&').at(-1)?.toLowerCase()||'';
  return colours.find(c=>label.includes(c.toLowerCase())||(c==='Grey'&&/charcoal|gray/.test(label))||(c==='Blue'&&/navy|midnight/.test(label))||(c==='Pink'&&/blush/.test(label)))||'Other';
}

export function filteredFinishes(products:Watch[], f:Filters): Finish[] {
  const terms=f.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const rows:Finish[]=[];
  for(const watch of products) {
    const {specs}=watch;
    if(watch.published===false || (f.collection && watch.collection!==f.collection)
      || (f.category && !watch.styleCategories.includes(f.category))
      || (f.movement && (specs.movement??'unconfirmed')!==f.movement)
      || (f.strap && specs.bandStyle!==f.strap && specs.strapMaterial!==f.strap)
      || (f.material && (specs.strapMaterial??'unconfirmed')!==f.material)
      || (f.size && String(specs.caseSizeMm??'unconfirmed')!==f.size)
      || (f.edit==='bestsellers'&&!watch.featured) || (f.edit==='new'&&!watch.isNew)) continue;
    watch.variants.forEach((variant,index)=>{
      const gender=genderOf(watch,variant);
      if(variant.active===false || (f.gender&&gender!==f.gender&&gender!=='unisex')
        || (f.colour&&dialColour(watch,variant)!==f.colour)
        || (f.category==='Gold'&&!/gold/i.test(variant.dial[0]))
        || ((f.min||f.max)&&(variant.price==null || (f.min&&Number(variant.price)<Number(f.min)) || (f.max&&Number(variant.price)>Number(f.max))))) return;
      const text=[watch.name,watch.sku,variant.sku,...variant.dial,...(variant.edition||[]),gender].join(' ').toLowerCase();
      if(terms.every(term=>text.includes(term))) rows.push({watch,variant,index});
    });
  }
  return rows.sort((a,b)=>{
    if(f.sort==='name') return a.watch.name.localeCompare(b.watch.name)||a.variant.dial[0].localeCompare(b.variant.dial[0]);
    if(f.sort==='newest') return Number(Boolean(b.watch.isNew))-Number(Boolean(a.watch.isNew))||(b.watch.nativeId??0)-(a.watch.nativeId??0);
    if(f.sort.startsWith('price')){
      const x=a.variant.price,y=b.variant.price;
      if(x==null||y==null) return Number(x==null)-Number(y==null);
      return (Number(x)-Number(y))*(f.sort==='price-asc'?1:-1);
    }
    return Number(Boolean(b.watch.featured))-Number(Boolean(a.watch.featured));
  });
}
