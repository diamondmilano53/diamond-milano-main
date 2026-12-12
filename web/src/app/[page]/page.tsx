import {notFound} from 'next/navigation';import {Information} from '@/components/information';
import {StructuredData} from '@/components/structured-data';
import {absoluteUrl} from '@/lib/search-metadata';
import store from '@/data/store-identity.json';
const titles:Record<string,string>={'our-story':'Our Story',contact:'Contact',delivery:'Delivery & Payment',returns:'Returns',warranty:'Warranty & Care',privacy:'Privacy',terms:'Terms'};
export async function generateMetadata({params}:{params:Promise<{page:string}>}){
 const {page}=await params;
 if(!Object.hasOwn(titles,page))notFound();
 const local:Record<string,{title:string;description:string}>={
   contact:{title:'Watch shop in Souk Al-Mubarakiya, Kuwait City',description:'Find Diamond Milano at '+store.address[0]+'. Contact our team about a watch or your order.'},
   delivery:{title:'Free watch delivery across Kuwait',description:'Delivery is free throughout Kuwait. Learn how to order a watch online and confirm availability, timing and payment with our team on WhatsApp.'}
 };
 return {...(local[page] || {title:titles[page]}),alternates:{canonical:'/'+page}};
}
export default async function Page({params}:{params:Promise<{page:string}>}){
 const {page}=await params;if(!Object.hasOwn(titles,page))notFound();
 return <>{page==='contact'&&<StructuredData value={{
   '@context':'https://schema.org','@type':'Store','@id':absoluteUrl('/contact#store'),
   name:store.brand,url:absoluteUrl('/'),logo:absoluteUrl('/brand.svg'),
   address:{'@type':'PostalAddress',streetAddress:'Shop No. '+store.shopNumber+', Souk Al-Mubarakiya',addressLocality:'Kuwait City',addressCountry:'KW'}
 }}/>}<Information page={page}/></>;
}
