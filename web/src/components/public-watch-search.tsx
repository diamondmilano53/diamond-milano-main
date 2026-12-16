'use client';
import {useWebMCP} from 'use-webmcp-tool';
import {useShop} from './shop';
import {publicWatchSearch} from '@/lib/public-watch-search';

export function PublicWatchSearch(){
 const {catalog,arabic,t}=useShop();
 useWebMCP({
  name:'findWatchFinishes',
  description:'Search the public Diamond Milano watch catalogue by model name, colour or exact SKU. Returns up to six exact-finish links and current KWD prices. Does not change a bag, place an order or arrange payment.',
  inputSchema:{type:'object',properties:{query:{type:'string',minLength:1,maxLength:120,description:'Watch name, colour or exact SKU in English or Arabic.'}},required:['query'],additionalProperties:false},
  annotations:{readOnlyHint:true},
  execute(input:unknown,{signal}){signal.throwIfAborted();return publicWatchSearch(catalog,input,arabic);},
 });
 return <form className="home-catalogue-search" id="home-catalogue-search" role="search" action="/collection" method="get" aria-labelledby="home-catalogue-search-label" {...{toolname:'searchWatches',tooldescription:'Open the public Diamond Milano watch collection filtered by a model, colour or exact SKU. No order is placed.'}}>
  <label id="home-catalogue-search-label" htmlFor="home-watch-query">{t('Find a watch or exact finish','ابحث عن ساعة أو لون محدّد')}</label>
  <div><input id="home-watch-query" name="q" type="search" required maxLength={120} placeholder={t('Try JustDate or DM-002-01','جرّب جست ديت أو DM-002-01')} {...{toolparamdescription:'Watch name, colour or exact SKU in English or Arabic.'}}/><button className="button" type="submit">{t('Search watches','ابحث عن ساعة')}</button></div>
 </form>;
}
