export class StoreConnectionError extends Error {
 constructor(){super('The store connection is temporarily unavailable. Please try again in a moment.');this.name='StoreConnectionError'}
}
export async function readApiJson(response:Response){
 if(!/^application\/(?:[\w.+-]+\+)?json(?:\s*;|$)/i.test(response.headers.get('Content-Type')||''))throw new StoreConnectionError();
 try{const data=await response.json();if(data===null||typeof data!=='object')throw new StoreConnectionError();return data}catch{throw new StoreConnectionError()}
}
export function accountErrorMessage(error:unknown,arabic:boolean){
 const unavailable=error instanceof StoreConnectionError||error instanceof TypeError||error instanceof SyntaxError||error instanceof DOMException;
 if(unavailable)return arabic?'الاتصال بالمتجر غير متاح مؤقتاً. يرجى المحاولة مجدداً بعد قليل.':'The store connection is temporarily unavailable. Please try again in a moment.';
 const message=error instanceof Error?error.message:'Please try again.';
 const translations:Record<string,string>={
  'The username or password is incorrect.':'اسم المستخدم أو كلمة المرور غير صحيحة.',
  'Too many requests':'محاولات كثيرة. يرجى الانتظار قليلاً ثم المحاولة مجدداً.',
  'Use your username or email address.':'استخدم اسم المستخدم أو بريدك الإلكتروني.',
  'Please try again.':'يرجى المحاولة مجدداً.',
  'The request could not be completed.':'تعذّر إكمال الطلب. يرجى المحاولة مجدداً.',
  'Request could not be completed':'تعذّر إكمال الطلب. يرجى المحاولة مجدداً.'
 };
 return arabic?translations[message]||message:message;
}
