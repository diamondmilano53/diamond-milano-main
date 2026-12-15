// Store only the random retry key, never delivery/contact details.
const storageKey='dm.checkout-request.v1';
export function pendingCheckoutKey(){
 try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(saved&&/^[a-f0-9-]{36}$/i.test(saved.key)&&Number.isFinite(saved.at)&&Date.now()-saved.at<86400000)return saved.key as string;}catch{}
 const key=crypto.randomUUID();try{sessionStorage.setItem(storageKey,JSON.stringify({key,at:Date.now()}));}catch{}return key;
}
export function clearCheckoutKey(){try{sessionStorage.removeItem(storageKey);}catch{}}
