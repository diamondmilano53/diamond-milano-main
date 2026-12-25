import assert from 'node:assert/strict';
import {test} from 'node:test';
import {proxyStoreRequest} from '../web/api-connection.mjs';
import {readApiJson,accountErrorMessage,StoreConnectionError} from '../web/src/lib/api-response.ts';
const request=()=>new Request('https://diamond.example.invalid/api/storefront/auth/login',{method:'POST',headers:{Origin:'https://diamond.example.invalid',Cookie:'test=session','Content-Type':'application/json'},body:JSON.stringify({username:'fictional@example.invalid',password:'fictional-only'})});
test('login proxy preserves the request, valid 401 JSON, cookies and status without replaying credentials',async()=>{
 let calls=0;const upstream=Response.json({error:'The username or password is incorrect.'},{status:401,headers:{'Set-Cookie':'test=cleared; Secure; HttpOnly','Cache-Control':'no-store'}});
 const response=await proxyStoreRequest(request(),'https://backend.example.invalid',async(r,o)=>{calls++;assert.equal(r.url,'https://backend.example.invalid/api/storefront/auth/login');assert.equal(r.headers.get('Origin'),'https://diamond.example.invalid');assert.equal(r.headers.get('Cookie'),'test=session');assert.equal(JSON.parse(await r.text()).username,'fictional@example.invalid');assert.equal(o.redirect,'manual');return upstream});assert.equal(response,upstream);assert.equal(calls,1);assert.equal(response.status,401);assert.match(response.headers.get('Set-Cookie'),/Secure/);
});
for(const status of [200,502,503])test('hosting HTML '+status+' becomes an uncached JSON service failure, never a login success',async()=>{
 let calls=0;const response=await proxyStoreRequest(request(),'https://backend.example.invalid',async()=>{calls++;return new Response('<!doctype html><title>Starting service</title>',{status,headers:{'Content-Type':'text/html'}})});assert.equal(calls,1);assert.equal(response.status,503);assert.equal(response.headers.get('Retry-After'),'5');assert.match(response.headers.get('Cache-Control'),/no-store/);assert.equal((await response.json()).error.code,'STORE_UNAVAILABLE');
});
test('unreachable API yields one JSON service failure; non-JSON invoice responses remain intact',async()=>{
 let calls=0;const r=await proxyStoreRequest(request(),'https://backend.example.invalid',async()=>{calls++;throw Error('Internal host details')});assert.equal(calls,1);assert.equal(r.status,503);assert.ok(!(await r.text()).includes('Internal host'));
 const invoice=new Response('<html>Invoice</html>',{headers:{'Content-Type':'text/html'}});assert.equal(await proxyStoreRequest(new Request('https://diamond.example.invalid/api/storefront/admin/orders/TEST/invoice'),'https://backend.example.invalid',async()=>invoice),invoice);
});
test('client rejects text, empty, malformed or primitive JSON with a safe localized connection error',async()=>{
 for(const [body,type]of [['<html>Starting</html>','text/html'],['','application/json'],['{','application/json'],['null','application/json'],['42','application/json']])await assert.rejects(()=>readApiJson(new Response(body,{headers:{'Content-Type':type}})),StoreConnectionError);
 assert.deepEqual(await readApiJson(Response.json({kind:null})),{kind:null});assert.deepEqual(await readApiJson(Response.json([])),[]);
 assert.match(accountErrorMessage(new StoreConnectionError(),false),/temporarily unavailable/);assert.match(accountErrorMessage(new StoreConnectionError(),true),/غير متاح/);assert.match(accountErrorMessage(new Error('The username or password is incorrect.'),true),/كلمة المرور/);assert.ok(!accountErrorMessage(new SyntaxError('Unexpected token <'),false).includes('Unexpected token'));
});
