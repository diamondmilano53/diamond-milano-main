export const reconnectStyles:string;
export const reconnectCopy:Record<'en'|'ar',{title:string;waiting:string;slow:string;stopped:string;retry:string;contact:string}>;
export function startStoreReconnect(copy?:typeof reconnectCopy):()=>void;
export function isStorefrontDocument(request:Request):boolean;
export function storefrontRecoveryResponse(request:Request):Response;
