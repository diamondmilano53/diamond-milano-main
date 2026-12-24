import manifest from '@/data/display-photos.json';
type Size={src:string;width:number};
const aliases=manifest.aliases as Record<string,string>;
const photos=manifest.images as Record<string,Size[]>;
/** Match the original URL, never the model name, finish position or colour. */
export function displayPhoto(src:string,preferredWidth=960){
 // A versioned or external URL can represent a later merchant photo; leave it.
 if(/[?#]/.test(src))return {src,srcSet:undefined};
 const path=src;
 const file=path.startsWith('/catalogue/')?path.slice(11):path.startsWith('/media/')?aliases[path.slice(7).replace(/\.webp$/,'')]:undefined;
 const sizes=file?photos[file]:undefined;
 if(!sizes?.length)return {src,srcSet:undefined};
 return {src:sizes.find(size=>size.width>=preferredWidth)?.src||sizes.at(-1)!.src,srcSet:sizes.map(size=>size.src+' '+size.width+'w').join(', ')};
}
