import{BuyingGuidePage,buyingGuideMetadata,type GuidePageProps}from'@/components/buying-guide-page';
export const generateMetadata=(props:GuidePageProps)=>buyingGuideMetadata(props,true);
export default function Page(props:GuidePageProps){return BuyingGuidePage(props,true);}
