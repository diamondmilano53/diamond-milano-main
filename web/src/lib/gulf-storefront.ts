import type {Pair} from './catalogue';

// Kuwait storefront settings; delivery and payment terms are confirmed by the business.
export const gulfStorefront={
 currency:'KWD',
 country:['Kuwait','الكويت'],
 messages:[
  ['Explore every model and colour','اكتشف كل طراز ولون'],
  ['Order enquiries on WhatsApp','استفسارات الطلب عبر واتساب'],
  ['Personal assistance from Diamond Milano','مساعدة شخصية من دايموند ميلانو'],
 ] as Pair[],
 // Enable a seasonal campaign only after the business approves its wording and terms.
 festival:null as null|'ramadan'|'eid'|'national-day'|'white-friday',
};
