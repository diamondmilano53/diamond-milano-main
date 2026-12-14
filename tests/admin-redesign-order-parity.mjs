import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';

const origin='http://127.0.0.1:54960',fixture='http://127.0.0.1:5195',out='output/playwright/admin-redesign/order-parity';
const environment=await(await fetch(fixture+'/__preview/status')).json();
assert.equal(environment.synthetic,true);assert.equal(environment.production,false);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'}),results={synthetic:true,production:false,checks:[],errors:[]};
const contexts=[];
async function login(role,width=1440){
 const context=await browser.newContext({viewport:{width,height:1000}});contexts.push(context);
 await context.route('https://wa.me/**',()=>{throw Error('This test must not open or send WhatsApp.');});
 const page=await context.newPage();page.setDefaultTimeout(45000);page.on('pageerror',e=>results.errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('dm.admin.locale','en'));
 await page.goto(fixture+'/__preview/admin?role='+role,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>document.body.classList.contains('dmux-shell')&&document.querySelector('#panel')?.getAttribute('aria-busy')==='false');
 return {context,page};
}
async function open(page,id){
 await page.evaluate(id=>window.DMAdminNavigate('orders',{order:id}),id);
 const drawer=page.locator('.dmux-drawer:not(.dmux-confirm)').last();
 await drawer.getByRole('heading',{name:'Collection and fulfillment evidence',exact:true}).waitFor();
 return drawer;
}
async function orders(context){const response=await context.request.get(origin+'/api/storefront/admin/orders');assert.equal(response.status(),200);return(await response.json()).orders;}
async function create(context,finish){
 const response=await context.request.post(origin+'/api/storefront/orders',{headers:{Origin:origin},data:{details:{consent:true,fullName:'Synthetic parity verification',phone:'+96500000000',country:'Kuwait',city:'Kuwait City',area:'Synthetic test area',block:'1',street:'Synthetic street',building:'1'},requestKey:crypto.randomUUID(),saveDetails:false,items:[{productId:finish.product.id,variant:finish.index,quantity:1}]}});
 assert.equal(response.status(),201,await response.text());return response.json();
}
try{
 const owner=await login('owner');
 const catalogue=await(await owner.context.request.get(origin+'/api/storefront/catalogue')).json(),product=catalogue.products.find(p=>p.variants.some(v=>v.sku==='DM-001-02')),index=product.variants.findIndex(v=>v.sku==='DM-001-02'),finish={product,index},beforeStock=product.variants[index].stock;
 const saved=await create(owner.context,finish),drawer=await open(owner.page,saved.id);
 assert.equal(await drawer.getByRole('button',{name:'Mark awaiting payment',exact:true}).count(),0);
 await drawer.getByRole('button',{name:'Confirm order',exact:true}).click();
 await owner.page.locator('.dmux-confirm').getByRole('button',{name:'Confirm order',exact:true}).click();
 await drawer.getByRole('button',{name:'Mark awaiting payment',exact:true}).waitFor();
 const beforeReport=await(await owner.context.request.get(origin+'/api/storefront/admin/control/reporting?range=today')).json();
 const commands=[];owner.page.on('request',request=>{if(request.method()==='POST'&&request.url().endsWith('/admin/orders/'+saved.id))commands.push(request.postDataJSON());});
 await drawer.getByRole('button',{name:'Mark awaiting payment',exact:true}).click();
 const waiting=owner.page.locator('.dmux-confirm');assert.match(await waiting.innerText(),/does not record a collection/);
 await waiting.getByRole('button',{name:'Cancel',exact:true}).click();
 assert.equal((await orders(owner.context)).find(o=>o.id===saved.id).status,'confirmed');
 await drawer.getByRole('button',{name:'Mark awaiting payment',exact:true}).click();
 await owner.page.locator('.dmux-confirm').getByRole('button',{name:'Mark awaiting payment',exact:true}).evaluate(button=>{button.click();button.click();});
 await owner.page.locator('.dmux-confirm').waitFor({state:'hidden'});
 const pending=(await orders(owner.context)).find(o=>o.id===saved.id);assert.equal(pending.status,'awaiting-payment');assert.equal(pending.collectionState,'pending');assert.equal(commands.filter(c=>c.status==='awaiting-payment').length,1);
 const afterReport=await(await owner.context.request.get(origin+'/api/storefront/admin/control/reporting?range=today')).json();assert.deepEqual(afterReport.current.collections,beforeReport.current.collections);
 const timeline=await(await owner.context.request.get(origin+'/api/storefront/admin/control/order-history/'+saved.id)).json();assert.equal(timeline.collectionEvidence.state,'not-recorded');
 assert.equal((await owner.context.request.get(origin+'/api/storefront/admin/orders/'+saved.id+'/invoice')).status(),409);
 const afterCatalogue=await(await owner.context.request.get(origin+'/api/storefront/catalogue')).json();assert.equal(afterCatalogue.products.find(p=>p.id===product.id).variants[index].stock,beforeStock);
 results.checks.push({test:'Confirmed to awaiting-payment requires confirmation; cancellation and double click are safe; no collection, invoice or stock deduction',order:saved.id,passed:true});
 const staff=await login('orders',390),staffDrawer=await open(staff.page,saved.id);assert.equal(await staffDrawer.getByRole('button',{name:'Delete customer details',exact:true}).count(),0);
 const staffSession=await(await staff.context.request.get(origin+'/api/storefront/admin/state')).json(),denied=await staff.context.request.delete(origin+'/api/storefront/admin/orders/'+saved.id,{headers:{Origin:origin,'X-CSRF-Token':staffSession.csrf}});assert.equal(denied.status(),403);assert.ok((await orders(owner.context)).some(o=>o.id===saved.id));
 results.checks.push({test:'Order staff have no redaction control and direct redaction API denies 403',passed:true});
 await staff.context.close();contexts.splice(contexts.indexOf(staff.context),1);
 await drawer.getByLabel('Private store note',{exact:true}).fill('Unsaved synthetic note');
 await drawer.getByRole('button',{name:'Delete customer details',exact:true}).click();
 const deletion=owner.page.locator('.dmux-confirm');assert.match(await deletion.innerText(),/financial records are retained/);assert.match(await deletion.innerText(),/permanently removes/);assert.match(await deletion.innerText(),/account is not deleted/);
 await deletion.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await drawer.getByLabel('Private store note',{exact:true}).inputValue(),'Unsaved synthetic note');assert.ok((await orders(owner.context)).some(o=>o.id===saved.id));
 await owner.page.screenshot({path:out+'/owner-redaction.png'});
 await drawer.getByRole('button',{name:'Delete customer details',exact:true}).click();await owner.page.locator('.dmux-confirm').getByRole('button',{name:'Delete customer details permanently',exact:true}).click();
 await drawer.waitFor({state:'hidden'});assert.ok(!(await orders(owner.context)).some(o=>o.id===saved.id));assert.equal(new URL(owner.page.url()).searchParams.get('order'),null);
 const financial=await(await owner.context.request.get(origin+'/api/storefront/admin/control/reporting?range=today')).json(),retained=financial.drilldowns.placed.rows.find(o=>o.id===saved.id);assert.ok(retained);assert.equal(retained.redacted,true);assert.equal(retained.placedValue.amount,saved.total);
 const retainedHistory=await(await owner.context.request.get(origin+'/api/storefront/admin/control/order-history/'+saved.id)).json();assert.ok(retainedHistory.events.length>=3);assert.ok(!JSON.stringify(financial).includes('Synthetic parity verification'));results.checks.push({test:'Owner redaction confirmation preserves unsaved note on cancellation, removes order PII and list entry after confirmation, retains financial value and status history',order:saved.id,passed:true});
 const superAdmin=await login('super'),superSaved=await create(superAdmin.context,finish),superDrawer=await open(superAdmin.page,superSaved.id);await superDrawer.getByRole('button',{name:'Delete customer details',exact:true}).click();await superAdmin.page.locator('.dmux-confirm').getByRole('button',{name:'Delete customer details permanently',exact:true}).click();await superDrawer.waitFor({state:'hidden'});assert.ok(!(await orders(superAdmin.context)).some(o=>o.id===superSaved.id));results.checks.push({test:'Super Admin retains the same guarded redaction action',passed:true});
 assert.deepEqual(results.errors,[]);console.log(JSON.stringify(results,null,2));
}finally{writeFileSync(out+'/result.json',JSON.stringify(results,null,2));for(const context of contexts)await context.close();await browser.close();}
