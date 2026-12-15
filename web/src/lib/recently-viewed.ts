export const recentHistoryKey='dm.recentlyViewed.v1';
export const recentHistoryLimit=12;
export type RecentFinish={productId:string;sku:string};

export function validRecentFinish(value:unknown):value is RecentFinish {
 if(!value||typeof value!=='object')return false;
 const row=value as Partial<RecentFinish>;
 return typeof row.productId==='string'&&/^[a-z\d][a-z\d-]{0,119}$/i.test(row.productId)
  &&typeof row.sku==='string'&&/^[a-z\d][a-z\d-]{0,79}$/i.test(row.sku);
}

export function parseRecentHistory(value:string|null):RecentFinish[] {
 if(!value||value.length>8000)return [];
 try{
  const parsed:unknown=JSON.parse(value);
  if(!Array.isArray(parsed))return [];
  const seen=new Set<string>();
  return parsed.filter(validRecentFinish).filter(row=>{
   const key=row.productId+'\0'+row.sku;
   if(seen.has(key))return false;
   seen.add(key);return true;
  }).slice(0,recentHistoryLimit).map(({productId,sku})=>({productId,sku}));
 }catch{return []}
}

export function rememberFinish(history:RecentFinish[],finish:RecentFinish):RecentFinish[] {
 if(!validRecentFinish(finish))return history;
 return [{productId:finish.productId,sku:finish.sku},...history.filter(row=>row.productId!==finish.productId||row.sku!==finish.sku)]
  .slice(0,recentHistoryLimit);
}
