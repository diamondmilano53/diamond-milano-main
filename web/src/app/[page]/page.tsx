import {notFound} from 'next/navigation';import {Information} from '@/components/information';
const titles:Record<string,string>={'our-story':'Our Story',contact:'Contact',delivery:'Delivery & Payment',returns:'Returns',warranty:'Warranty & Care',privacy:'Privacy',terms:'Terms'};
export async function generateMetadata({params}:{params:Promise<{page:string}>}){const {page}=await params;return {title:titles[page]||'Page not found'}}
export default async function Page({params}:{params:Promise<{page:string}>}){const {page}=await params;if(!Object.hasOwn(titles,page))notFound();return <Information page={page}/>}
