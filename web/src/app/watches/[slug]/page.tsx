import {notFound} from 'next/navigation';
import {getCatalogue} from '@/lib/catalogue-server';
import {WatchDetail} from '@/components/watch-detail';
import {resolveFinish,productTitle,finishHref,publicSlug,brandLabel,editorialText} from '@/lib/catalogue';
type Props={params:Promise<{slug:string}>;searchParams:Promise<{sku?:string;variant?:string}>};
async function selection({params,searchParams}:Props){
 const {slug}=await params,query=await searchParams,catalog=await getCatalogue();
 const watch=catalog.products.find(p=>p.published!==false&&(p.slug===slug||publicSlug(p)===slug));
 if(!watch)notFound();
 const index=resolveFinish(watch,query);
 if(index<0||!watch.variants[index]||watch.variants[index].active===false)notFound();
 return {watch,index,catalog};
}
export async function generateMetadata(props:Props){
 const {watch,index,catalog}=await selection(props),variant=watch.variants[index];
 const title=productTitle(watch,variant)+' · '+variant.dial[0];
 const description='Replica design sold by Diamond Milano. '+editorialText(watch.description);
 return {title,description,alternates:{canonical:finishHref(watch,index)},openGraph:{title,description,url:finishHref(watch,index),images:[{url:catalog.images[variant.images[0]],alt:[brandLabel(variant),productTitle(watch,variant),variant.dial[0],variant.sku].filter(Boolean).join(' · ')}]}};
}
export default async function Page(props:Props){
 const {watch,index,catalog}=await selection(props),variant=watch.variants[index];
 const product={description:'Replica design sold by Diamond Milano.', '@context':'https://schema.org','@type':'Product',name:productTitle(watch,variant),sku:variant.sku,image:catalog.images[variant.images[0]],url:finishHref(watch,index),...(brandLabel(variant)?{brand:{'@type':'Brand',name:brandLabel(variant)}}:{})};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(product).replace(/</g,'\\u003c')}}/><WatchDetail key={watch.id+':'+variant.sku} watch={watch} initialVariant={index}/></>;
}
