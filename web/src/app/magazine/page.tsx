import {Magazine} from '@/components/information';
import {buyingGuides} from '@/data/buying-guides';
export const metadata={title:'Watch buying guides & model journal in Kuwait',description:'Compare watch finishes, read practical buying guides and explore Diamond Milano’s catalogue with current KWD prices and free Kuwait delivery.',alternates:{canonical:'/magazine'}};
export default function Page(){return <Magazine guideLinks={buyingGuides.map(({slug,title,description})=>({slug,title,description}))}/>}
