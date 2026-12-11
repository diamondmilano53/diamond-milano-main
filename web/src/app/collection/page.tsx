import {Collection} from '@/components/collection';import type {Metadata} from 'next';import {emptyFilters,type Filters} from '@/lib/filters';
export const metadata:Metadata={title:'The Collection'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams;const initial:Partial<Filters>={};for(const key of Object.keys(emptyFilters) as (keyof Filters)[]){const value=query[key];if(typeof value==='string')initial[key]=value}return <Collection initial={initial} key={JSON.stringify(initial)}/>}
