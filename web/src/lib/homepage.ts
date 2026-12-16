export const isHomePath=(path:string)=>path==='/'||path==='/ar';
export const homePath=(arabic=false)=>arabic?'/ar':'/';
export const homeTitle=['Diamond Milano | Watches in Kuwait','دايموند ميلانو | ساعات في الكويت'] as const;
export const homeDescription=[
 'Shop men’s and women’s watches in Kuwait. Compare exact colours, see prices in KWD and order with free delivery across Kuwait.',
 'تسوّق ساعات رجالية ونسائية في الكويت. قارن الألوان واطّلع على الأسعار بالدينار الكويتي واطلب مع التوصيل المجاني إلى جميع مناطق الكويت.'
] as const;
export const homeLead=[
 'Find men’s and women’s watches at Diamond Milano in Kuwait. Compare dial colours and bracelet finishes, check the price of your selected watch in KWD, and order with free Kuwait delivery. You can also visit Shop No. 21 in Souk Al-Mubarakiya, Kuwait City.',
 'اكتشف ساعات رجالية ونسائية لدى دايموند ميلانو في الكويت. قارن ألوان الميناء والسوار، واطّلع على سعر الساعة المختارة بالدينار الكويتي، واطلب مع التوصيل المجاني داخل الكويت. ويمكنك زيارة محل رقم ٢١ في سوق المباركية بمدينة الكويت.'
] as const;
