import store from '@/data/store-identity.json';
import {absoluteUrl} from './search-metadata';
import {homePath,homeTitle,homeDescription} from './homepage';
import {buyingGuides,guidePublicationDate} from '@/data/buying-guides';
import {guideHref} from './guide-links';
import {guideModifiedDate} from '@/data/editorial-metadata';

export function storeSchema(){return {
 '@type':'Store','@id':absoluteUrl('/contact#store'),name:store.brand,url:absoluteUrl('/'),logo:absoluteUrl('/brand.svg'),
 telephone:store.shopPhones[0],sameAs:[store.social.instagram,store.social.tiktok],
 description:'Watch shop in Souk Al-Mubarakiya, Kuwait City, offering online watch orders and free delivery across Kuwait.',currenciesAccepted:'KWD',areaServed:{'@type':'Country',name:'Kuwait'},
 address:{'@type':'PostalAddress',streetAddress:'Shop No. '+store.shopNumber+', Souk Al-Mubarakiya',addressLocality:'Kuwait City',addressCountry:'KW'}
};}
export function homepageSchema(arabic=false){const lang=Number(arabic),url=absoluteUrl(homePath(arabic)),author={'@id':absoluteUrl('/contact#store'),name:store.brand,url:absoluteUrl('/our-story'),sameAs:[store.social.instagram,store.social.tiktok]};return {'@context':'https://schema.org','@graph':[
 storeSchema(),
 {'@type':'WebSite','@id':absoluteUrl('/#website'),url:absoluteUrl('/'),name:'Diamond Milano',description:homeDescription[0],inLanguage:['en-KW','ar-KW'],publisher:{'@id':absoluteUrl('/contact#store')},potentialAction:{'@type':'SearchAction',target:{'@type':'EntryPoint',urlTemplate:absoluteUrl('/collection')+'?q={search_term_string}'},'query-input':'required name=search_term_string'}},
 {'@type':'WebPage','@id':url+'#webpage',url,name:homeTitle[lang],description:homeDescription[lang],inLanguage:arabic?'ar-KW':'en-KW',author,isPartOf:{'@id':absoluteUrl('/#website')},about:{'@id':absoluteUrl('/contact#store')}},
 {'@type':'ItemList','@id':url+'#watch-shopping-kuwait',name:arabic?'أدلة شراء الساعات من دايموند ميلانو':'Diamond Milano watch buying guides',numberOfItems:buyingGuides.length,itemListElement:buyingGuides.map((guide,index)=>({'@type':'ListItem',position:index+1,item:{'@type':'BlogPosting','@id':absoluteUrl(guideHref(guide.slug,arabic))+'#article',url:absoluteUrl(guideHref(guide.slug,arabic)),mainEntityOfPage:absoluteUrl(guideHref(guide.slug,arabic)),headline:guide.title[lang],description:guide.description[lang],inLanguage:arabic?'ar-KW':'en-KW',datePublished:guidePublicationDate,dateModified:guideModifiedDate,author,publisher:{'@id':absoluteUrl('/contact#store')}}}))}
]};}
