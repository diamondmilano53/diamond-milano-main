import {notFound} from 'next/navigation';import {getCatalogue} from '@/lib/catalogue-server';import {Magazine} from '@/components/information';
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params,catalog=await getCatalogue(),watch=catalog.products.find(p=>p.slug===slug.replace(/^watch-/,''));if(!watch)notFound();return <Magazine watch={watch}/>}
