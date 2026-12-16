import type {Metadata} from 'next';
import {absoluteUrl} from './search-metadata';
import {homePath,homeTitle,homeDescription} from './homepage';
export function homepageMetadata(arabic=false):Metadata{
 const lang=Number(arabic),url=homePath(arabic);
 return {title:{absolute:homeTitle[lang]},description:homeDescription[lang],authors:[{name:'Diamond Milano',url:absoluteUrl('/our-story')}],publisher:'Diamond Milano',alternates:{canonical:url,languages:{'en-KW':absoluteUrl('/'),'ar-KW':absoluteUrl('/ar'),'x-default':absoluteUrl('/')}},openGraph:{title:homeTitle[lang],description:homeDescription[lang],url,siteName:'Diamond Milano',locale:arabic?'ar_KW':'en_KW',alternateLocale:[arabic?'en_KW':'ar_KW'],images:['/films/diamond-milano-motion-v6.webp']}};
}
