import {Home} from '@/components/home';
import {StructuredData} from '@/components/structured-data';
import {homepageSchema} from '@/lib/business-schema';
import {buyingGuides} from '@/data/buying-guides';
export const metadata = { alternates: { canonical: '/' }, openGraph: { title: 'Diamond Milano | Watches in Kuwait', description: 'Shop watches online with free Kuwait delivery, or visit Shop No. 21 in Souk Al-Mubarakiya, Kuwait City.', url: '/', images: ['/hero.jpg'] } };
export default function Page(){return <><StructuredData value={homepageSchema()}/><Home guideLinks={buyingGuides.map(({slug,title,description})=>({slug,title,description}))}/></>}
