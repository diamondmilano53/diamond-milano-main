import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import ts from '../web/node_modules/typescript/lib/typescript.js';

const source=ts.transpileModule(readFileSync('web/src/lib/commerce-events.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const storage=new Map(),session=new Map(),scripts=new Map(),target=new EventTarget();
let storageBlocked=false;
const context=createContext({exports:{},URLSearchParams,Event,CustomEvent,crypto,navigator:{doNotTrack:'0',globalPrivacyControl:false},location:{origin:'https://diamondmilano.com',pathname:'/watches/justdate',search:'?sku=DM-002-01&utm_source=launch&utm_medium=social&utm_campaign=Summer&utm_term=private%40example.invalid&utm_content=96599999999&email=private%40example.invalid'},
 localStorage:{getItem:key=>{if(storageBlocked)throw Error('Blocked');return storage.get(key)||null},setItem:(key,value)=>{if(storageBlocked)throw Error('Blocked');storage.set(key,value)}},
 sessionStorage:{getItem:key=>session.get(key)||null,setItem:(key,value)=>session.set(key,value),removeItem:key=>session.delete(key)},
 document:{head:{append:script=>scripts.set(script.id,script)},getElementById:id=>scripts.get(id),createElement:()=>({remove(){scripts.delete(this.id)}})},
 window:{dispatchEvent:event=>target.dispatchEvent(event)}});
runInContext(source,context);const api=context.exports;
const variant={sku:'DM-002-01',active:true,price:'10.000'},watch={published:true,variants:[variant]},catalog={products:[watch]};
assert.equal(api.measurementId(' g-abcd12345 '),'G-ABCD12345');assert.equal(api.measurementId('https://collector.invalid'),'');assert.equal(api.measurementId(),'');
assert.equal(api.cleanAnalyticsPath('/ar'),'/ar');assert.equal(api.cleanAnalyticsPath('/ar/account'),'');
assert.equal(api.cleanAnalyticsPath('/shopping-in-kuwait'),'/shopping-in-kuwait');assert.equal(api.cleanAnalyticsPath('/account'),'');assert.equal(api.cleanAnalyticsPath('/admin/evolix'),'');
const detail={id:'unique-test',name:'add_to_cart',items:[{sku:'DM-002-01',quantity:2,price:0.001,email:'private@example.invalid'}],email:'private@example.invalid'};
const payload=api.commercePayload(detail,catalog);assert.equal(payload.params.currency,'KWD');assert.equal(payload.params.value,20);assert.equal(payload.params.items[0].item_id,'DM-002-01');assert.ok(!JSON.stringify(payload).includes('private'));
assert.equal(api.commercePayload({...detail,name:'purchase'},catalog),undefined);assert.equal(api.commercePayload({...detail,items:[{sku:'UNKNOWN',quantity:1}]},catalog),undefined);assert.equal(api.commercePayload({...detail,items:[{sku:'DM-002-01',quantity:0}]},catalog),undefined);
assert.equal(api.commercePayload({...detail,name:'share',method:'cancelled'},catalog),undefined);
assert.equal(api.commercePayload({...detail,name:'share',method:'copy'},catalog).params.method,'copy');
const unpriced=api.commercePayload(detail,{products:[{...watch,variants:[{...variant,price:null}]}]});assert.ok(!Object.hasOwn(unpriced.params,'value'));assert.ok(!Object.hasOwn(unpriced.params.items[0],'price'));
let emitted;target.addEventListener(api.commerceEventName,event=>{emitted=event.detail});api.emitCommerceEvent('share',[{sku:'DM-002-01',quantity:1,email:'private@example.invalid'}],'copy');assert.ok(emitted);assert.ok(!JSON.stringify(emitted).includes('private'));assert.deepEqual(Object.keys(emitted.items[0]),['sku','quantity']);
assert.equal(api.captureCampaign,undefined);assert.equal(session.size,0);
const client=api.analyticsClient('G-ABCD12345');client.activate();assert.equal(scripts.size,0);
api.saveMarketingConsent('granted');client.activate();assert.equal(scripts.size,1);assert.equal(scripts.get('dm-ga4-script').referrerPolicy,'no-referrer');
session.set(api.campaignStorageKey,'legacy campaign data');
client.send('add_to_cart',payload.params);const commands=Array.from(context.window.dataLayer,row=>Array.from(row)),event=commands.find(row=>row[0]==='event');assert.equal(event[2].page_location,'https://diamondmilano.com/watches/justdate');assert.equal(event[2].page_referrer,'');assert.ok(!JSON.stringify(event).includes('private'));assert.ok(!JSON.stringify(event).includes('campaign'));const defaults=commands.find(row=>row[0]==='set');assert.equal(defaults[1].send_page_view,false);assert.equal(defaults[1].page_location,'https://diamondmilano.com/watches/justdate');assert.equal(commands[0][0],'set');
storage.set(api.marketingConsentKey,'denied');assert.equal(api.readMarketingConsent(true),'denied');client.revoke();assert.equal(session.size,0);assert.equal(scripts.size,0);assert.equal(context.window['ga-disable-G-ABCD12345'],true);
const count=context.window.dataLayer.length;client.send('add_to_cart',payload.params);assert.equal(context.window.dataLayer.length,count);
context.navigator.doNotTrack='1';api.saveMarketingConsent('granted');assert.equal(api.readMarketingConsent(),'denied');client.activate();assert.equal(scripts.size,0);
context.navigator.doNotTrack='0';context.navigator.globalPrivacyControl=true;assert.equal(api.readMarketingConsent(),'denied');context.navigator.globalPrivacyControl=false;
storageBlocked=true;api.saveMarketingConsent('granted');assert.equal(api.readMarketingConsent(true),'granted');api.saveMarketingConsent('denied');assert.equal(api.readMarketingConsent(true),'denied');
console.log('PASS: canonical exact-SKU KWD events, unpriced values, consent gating/revocation, DNT/GPC, storage failure, global initialization defaults and exclusion of URL/campaign text. No vendor network transport was executed.');
