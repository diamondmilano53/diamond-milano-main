import verifiedWebpKeys from '@/data/webp-media-keys.json';
import type{Catalog}from './catalogue';

const known=new Set(verifiedWebpKeys);
/** Only verified WebP objects gain a descriptive alias; IDs and records stay intact. */
export function modernImageUrl(value:string){
 const match=/^\/media\/([^/?#]+)([?#].*)?$/.exec(value);
 return match&&known.has(match[1])?'/media/'+match[1]+'.webp'+(match[2]||''):value;
}
export function modernCatalogueImages(catalog:Catalog):Catalog{
 return {...catalog,images:Object.fromEntries(Object.entries(catalog.images).map(([key,url])=>[key,modernImageUrl(url)])),details:Object.fromEntries(Object.entries(catalog.details).map(([key,detail])=>[key,detail.cardImage?{...detail,cardImage:modernImageUrl(detail.cardImage)}:detail]))};
}
