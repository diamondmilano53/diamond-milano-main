import {notFound} from 'next/navigation';
import {getCatalogue} from '@/lib/catalogue-server';
import {Magazine} from '@/components/information';
import {firstFinish,modelStory,productTitle} from '@/lib/catalogue';
type Props={params:Promise<{slug:string}>};

async function selection(params:Props['params']) {
  const {slug}=await params,catalog=await getCatalogue();
  const watch=catalog.products.find(p=>p.slug===slug.replace(/^watch-/,''));
  if(!watch)notFound();
  return {watch,catalog};
}
export async function generateMetadata({params}:Props) {
  const {watch,catalog}=await selection(params),variant=watch.variants[firstFinish(watch)];
  const title=productTitle(watch,variant)+' · The Watch Journal',description=modelStory(watch);
  const canonical='/magazine/'+watch.slug;
  return {title,description,alternates:{canonical},openGraph:{title,description,url:canonical,images:[{url:catalog.images[variant.images.find(id=>!id.startsWith('aplus-'))||variant.images[0]],alt:productTitle(watch,variant)+' · '+variant.dial[0]}]}};
}
export default async function Page({params}:Props) {
  const {watch}=await selection(params);
  return <Magazine watch={watch}/>;
}
