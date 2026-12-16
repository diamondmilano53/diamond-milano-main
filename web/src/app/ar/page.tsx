import {getCatalogue} from '@/lib/catalogue-server';
import {Home} from '@/components/home';
import {StructuredData} from '@/components/structured-data';
import {homepageSchema} from '@/lib/business-schema';
import {homepageMetadata} from '@/lib/homepage-metadata';
import {buyingGuides} from '@/data/buying-guides';

export const metadata=homepageMetadata(true);
export default async function Page(){const catalog=await getCatalogue();return <><StructuredData value={homepageSchema(true,catalog)}/><Home guideLinks={buyingGuides.map(({slug,title,description})=>({slug,title,description}))}/></>}
