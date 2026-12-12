import {Collection} from '@/components/collection';import type {Metadata} from 'next';import {emptyFilters,type Filters} from '@/lib/filters';
import {getCatalogue} from '@/lib/catalogue-server';
import {collectionMetadata} from '@/lib/search-metadata';
export async function generateMetadata({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}):Promise<Metadata>{
  return collectionMetadata(await searchParams,(await getCatalogue()).products);
}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams;const initial:Partial<Filters>={};for(const key of Object.keys(emptyFilters) as (keyof Filters)[]){const value=query[key];if(typeof value==='string')initial[key]=value}return <Collection initial={initial} key={JSON.stringify(initial)}/>}
