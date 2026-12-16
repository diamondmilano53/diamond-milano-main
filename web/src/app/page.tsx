import {Home} from '@/components/home';
import {StructuredData} from '@/components/structured-data';
import {homepageSchema} from '@/lib/business-schema';
import {buyingGuides} from '@/data/buying-guides';
import {homepageMetadata} from '@/lib/homepage-metadata';
export const metadata = homepageMetadata();
export default function Page(){return <><StructuredData value={homepageSchema()}/><Home guideLinks={buyingGuides.map(({slug,title,description})=>({slug,title,description}))}/></>}
