export const isHomePath=(path:string)=>path==='/'||path==='/ar';
export const homePath=(arabic=false)=>arabic?'/ar':'/';
export const homeTitle=['Diamond Milano | Watches in Kuwait','دايموند ميلانو | ساعات في الكويت'] as const;
export const homeDescription=[
 'Shop Diamond Milano and Time Me watches in Kuwait. Compare dial colours and prices in KWD. Free delivery across Kuwait.',
 'تسوّق ساعات دايموند ميلانو وتايم مي في الكويت. قارن ألوان الميناء والأسعار بالدينار الكويتي. توصيل مجاني إلى جميع مناطق الكويت.'
] as const;
