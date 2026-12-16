/** Both historical IDs and explicit WebP URLs address the same R2 object. */
export function publicImageKey(pathname,aliases){
 if(Object.hasOwn(aliases,pathname))return 'store/'+aliases[pathname];
 const source=pathname.endsWith('.webp')&&Object.hasOwn(aliases,pathname.slice(0,-5))?pathname.slice(0,-5):undefined;
 if(source&&aliases[source].endsWith('.webp'))return 'store/'+aliases[source];
 if(/^\/(?:catalogue|editorial)\/[a-zA-Z0-9_-]+\.webp$/.test(pathname)||['/hero.jpg','/hero-studio-v2.webp','/brand.svg'].includes(pathname))return 'store'+pathname;
 if(/^\/media\/uploads\/[a-f0-9]{64}\.webp$/.test(pathname))return pathname.slice(1);
}
