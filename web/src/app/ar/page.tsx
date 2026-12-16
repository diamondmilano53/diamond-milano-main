import {Home} from '@/components/home';
import {StructuredData} from '@/components/structured-data';
import {homepageSchema} from '@/lib/business-schema';
import {homepageMetadata} from '@/lib/homepage-metadata';
import {buyingGuides} from '@/data/buying-guides';

export const metadata=homepageMetadata(true);
export default function Page(){return <><StructuredData value={homepageSchema(true)}/><Home guideLinks={buyingGuides.map(({slug,title,description})=>({slug,title,description}))}/></>}
