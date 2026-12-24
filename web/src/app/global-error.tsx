'use client';
import {useEffect} from 'react';
import {reconnectCopy,reconnectStyles,startStoreReconnect} from '../../storefront-recovery.mjs';
export default function GlobalError(){
 useEffect(()=>startStoreReconnect(),[]);
 const copy=reconnectCopy.en;
 return <html lang="en"><head><style>{reconnectStyles}</style></head><body><main className="dm-connect"><img className="dm-connect-logo" src="/brand.svg" width="160" height="65" alt="Diamond Milano"/><div className="dm-connect-progress" aria-hidden="true"><span/></div><h1 data-reconnect="title">{copy.title}</h1><p id="dm-reconnect-status" role="status" aria-live="polite">{copy.waiting}</p><div className="dm-connect-actions"><button id="dm-reconnect-retry" data-reconnect="retry" type="button">{copy.retry}</button><a data-reconnect="contact" href="https://wa.me/96567795741">{copy.contact}</a></div></main></body></html>;
}
