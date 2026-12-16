import {CommerceAnalytics} from '@/components/commerce-analytics';
import {VisitCounter} from '@/components/visit-counter';import type {Metadata} from 'next';import {getCatalogue} from '@/lib/catalogue-server';import {ShopProvider} from '@/components/shop';import {Header} from '@/components/header';import {Footer} from '@/components/footer';import {CompareBar} from '@/components/product-card';import './globals.css';import './storefront.css';import './retail.css';import './gulf.css';import './motion.css';
import {GulfTicker,GulfWhatsApp} from '@/components/gulf-utilities';
import {StorefrontMotion} from '@/components/storefront-motion';
import {siteOrigin} from '@/lib/search-metadata';
import '@/components/commerce-refinement.css';
import './refinement.css';
import './dark-mode.css';
import './motion-review.css';
import './announcement.css';
import './watch-guides.css';
export const metadata:Metadata={metadataBase:siteOrigin,title:{default:'Diamond Milano | Watches in Kuwait',template:'%s · Diamond Milano'},description:'Shop men’s and women’s watches in Kuwait. Explore each finish, see prices in KWD and order with free delivery across Kuwait.',appleWebApp:{capable:true,title:'Diamond Milano',statusBarStyle:'default'},formatDetection:{telephone:false,address:false,email:false},icons:{apple:[{url:'/apple-touch-icon.png',sizes:'180x180',type:'image/png'}],icon:[{url:'/favicon-96.png',type:'image/png',sizes:'96x96'},{url:'/favicon.ico',type:'image/x-icon',sizes:'16x16 32x32 48x48 96x96'}]}};
export default async function RootLayout({children}:{children:React.ReactNode}){const catalog=await getCatalogue();return <ShopProvider catalog={catalog} sitemapHref={new URL('/sitemap.xml',siteOrigin).href}><CommerceAnalytics ga4Id={process.env.GA4_MANUAL_COLLECTION_READY==='true'?process.env.GA4_MEASUREMENT_ID:undefined}/><StorefrontMotion/><VisitCounter enabled={catalog.settings?.analyticsEnabled===true}/><GulfTicker/><Header/><div id="smooth-wrapper"><div id="smooth-content"><div className="smooth-header-space" aria-hidden="true"/><div id="cookie-preferences-default"/><main id="main" tabIndex={-1}>{children}</main><Footer year={new Date().getFullYear()} cookieSettings={process.env.GA4_MANUAL_COLLECTION_READY==='true'&&Boolean(process.env.GA4_MEASUREMENT_ID)}/></div></div><CompareBar/><GulfWhatsApp/></ShopProvider>}
