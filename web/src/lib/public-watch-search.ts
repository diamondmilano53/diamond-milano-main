import {emptyFilters,filteredFinishes} from './filters';
import {finishHref,productTitle,type Catalog} from './catalogue';

/** Read-only projection of the same public search used by shoppers. */
export function publicWatchSearch(catalog:Catalog,input:unknown,arabic=false){
 if(!input||typeof input!=='object'||!('query'in input)||typeof input.query!=='string')throw new Error('Enter a watch name, colour or exact SKU.');
 const query=input.query.trim();
 if(!query||query.length>120)throw new Error('Use a search between 1 and 120 characters.');
 const rows=filteredFinishes(catalog.products,{...emptyFilters,q:query});
 return {currency:'KWD',total:rows.length,results:rows.slice(0,6).map(({watch,variant,index})=>({sku:variant.sku,name:productTitle(watch,variant,arabic),finish:variant.dial[Number(arabic)],price:variant.price??null,url:finishHref(watch,index,arabic)}))};
}
