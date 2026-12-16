import store from '@/data/store-identity.json';
import {absoluteUrl} from './search-metadata';

export function storeSchema(){return {
 '@type':'Store','@id':absoluteUrl('/contact#store'),name:store.brand,url:absoluteUrl('/'),logo:absoluteUrl('/brand.svg'),
 telephone:store.shopPhones[0],sameAs:[store.social.instagram,store.social.tiktok],
 address:{'@type':'PostalAddress',streetAddress:'Shop No. '+store.shopNumber+', Souk Al-Mubarakiya',addressLocality:'Kuwait City',addressCountry:'KW'}
};}
export function homepageSchema(){return {'@context':'https://schema.org','@graph':[
 storeSchema(),
 {'@type':'WebSite','@id':absoluteUrl('/#website'),url:absoluteUrl('/'),name:'Diamond Milano',inLanguage:['en-KW','ar-KW'],publisher:{'@id':absoluteUrl('/contact#store')}},
 {'@type':'WebPage','@id':absoluteUrl('/#webpage'),url:absoluteUrl('/'),name:'Diamond Milano | Watches in Kuwait',isPartOf:{'@id':absoluteUrl('/#website')},about:{'@id':absoluteUrl('/contact#store')}}
]};}
