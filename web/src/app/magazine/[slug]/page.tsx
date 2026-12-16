import {notFound} from 'next/navigation';
import {getCatalogue} from '@/lib/catalogue-server';
import {Magazine} from '@/components/information';
import {firstFinish,modelStory,productTitle} from '@/lib/catalogue';
import {StructuredData} from '@/components/structured-data';
import {absoluteUrl} from '@/lib/search-metadata';
import {storeSchema} from '@/lib/business-schema';
type Props={params:Promise<{slug:string}>};

async function selection(params:Props['params']) {
  const {slug}=await params,catalog=await getCatalogue();
  const watch=catalog.products.find(p=>p.published!==false&&p.slug===slug)
    ||catalog.products.find(p=>p.published!==false&&p.slug===slug.replace(/^watch-/,''));
  if(!watch||!watch.variants.some(v=>v.active!==false))notFound();
  return {watch,catalog};
}
export async function generateMetadata({params}:Props) {
  const {watch,catalog}=await selection(params),variant=watch.variants[firstFinish(watch)];
  const title=productTitle(watch,variant)+' watches in Kuwait · Finish guide',description=modelStory(watch);
  const canonical='/magazine/'+watch.slug;
  return {title,description,alternates:{canonical},openGraph:{title,description,url:canonical,images:[{url:catalog.images[variant.images.find(id=>!id.startsWith('aplus-'))||variant.images[0]],alt:productTitle(watch,variant)+' · '+variant.dial[0]}]}};
}
export default async function Page({params}:Props) {
  const {watch,catalog}=await selection(params),variant=watch.variants[firstFinish(watch)],url=absoluteUrl('/magazine/'+watch.slug);
  return <><StructuredData value={{'@context':'https://schema.org','@graph':[storeSchema(),{'@type':'Article','@id':url+'#article',url,mainEntityOfPage:url,headline:productTitle(watch,variant)+' watches in Kuwait · Finish guide',description:modelStory(watch),author:{'@id':absoluteUrl('/contact#store')},publisher:{'@id':absoluteUrl('/contact#store')},image:[absoluteUrl(catalog.images[variant.images[0]])]}]}}/><Magazine watch={watch}/></>;
}
