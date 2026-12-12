import {genderOf,type Watch} from './catalogue';

export function availableStartingPrices(products:Watch[]){
 const result:{men:number|null;women:number|null}={men:null,women:null};
 for(const watch of products){
  if(watch.published===false||watch.stockStatus==='OUT_OF_STOCK')continue;
  for(const variant of watch.variants){
   if(variant.active===false||variant.stock===0)continue;
   const inStock=variant.stock!=null?Number.isSafeInteger(variant.stock)&&variant.stock>0:watch.stockStatus==='IN_STOCK';
   if(!inStock||variant.price==null||!/^\d+(?:\.\d{1,3})?$/.test(String(variant.price)))continue;
   const price=Math.round(Number(variant.price)*1000),gender=genderOf(watch,variant);
   if(!Number.isSafeInteger(price)||price<0||!(gender==='men'||gender==='women'))continue;
   if(result[gender]===null||price<result[gender])result[gender]=price;
  }
 }
 return result;
}
