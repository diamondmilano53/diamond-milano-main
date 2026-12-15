/* Incremental view adapter. ?admin-ui=classic keeps the existing controllers. */
(()=>{
 'use strict';
 if(new URLSearchParams(location.search).get('admin-ui')==='classic')return;
 const modules=window.DMAdminModules??={};
 const legacy={renderCatalogue,renderListingCount,renderLibrary,renderOverview,renderReports,renderTraffic,renderOrders,renderBuyers,renderReturns,renderAudit};
 window.DMAdminLegacy=legacy;
 const canView=(view,account=state.account)=>Boolean(account?.tabs&&(view==='workspace'||view==='inventory'&&account.tabs.includes('listing-count')||account.tabs.includes(view)));
 window.DMAdminCanView=canView;
 const originalPrepare=prepareAccess;
 prepareAccess=function(){const wanted=tab;originalPrepare();tab=canView(wanted)?wanted:(state.account.tabs.includes('dashboard')?'dashboard':state.account.role==='CONTENT_MANAGER'?'content':'workspace');for(const item of document.querySelectorAll('[data-tab]'))item.hidden=!canView(item.dataset.tab);window.DMAdminUX?.sync({view:tab,account:state.account});};
 window.DMAdminNavigate=async function(view,params={}){
  if(!canView(view)){notice('This workspace is not available for your role.',true);return false;}
  if(dirty){const discard=await window.DMAdminUX.confirm({title:'Unsaved changes',description:'Discard this unsaved edit and open another workspace?',confirmLabel:'Discard changes',destructive:true});if(!discard)return false;}
  for(const dialog of document.querySelectorAll('dialog[open]')){dialog.dispatchEvent(new Event('dm:admin-discard'));dialog.close();}
  dirty=false;draft=null;tab=view;closeControlNavigation(false);
  const query=new URLSearchParams(location.search);query.set('view',view);if(view!=='orders')query.delete('order');
  for(const [key,value]of Object.entries(params)){if(value==null||value==='')query.delete(key);else query.set(key,String(value));}
  history.pushState(null,'',state.account.dashboard+'?'+query);render();el('page-title').focus();return true;
 };
 changeControlTab=next=>window.DMAdminNavigate(next);
 let epoch=0,settledUrl=location.href;
 render=function(){
  if(!state.account)return;const current=++epoch;
  if(!canView(tab))tab=state.account.tabs.includes('dashboard')?'dashboard':state.account.role==='CONTENT_MANAGER'?'content':'workspace';
  el('page-title').textContent=controlTitles[tab]||({workspace:'Your workspace',inventory:'Inventory'})[tab]||'Store management';
  el('new-product').hidden=tab!=='products';el('stats').hidden=true;el('page-intro').hidden=true;
  for(const item of document.querySelectorAll('[data-tab]')){const selected=item.dataset.tab===tab;item.setAttribute('aria-current',selected?'page':'false');item.classList.toggle('active',selected);item.hidden=!canView(item.dataset.tab);}
  const query=new URLSearchParams(location.search);query.set('view',tab);if(tab!=='orders')query.delete('order');history.replaceState(null,'',state.account.dashboard+'?'+query);settledUrl=location.href;
  const panel=el('panel'),view=node('div','control-view');panel.replaceChildren(view);panel.setAttribute('aria-busy','true');
  window.DMAdminUX?.beforeRender({view:tab,account:state.account});
  if(catalogue.preview?.synthetic&&!document.querySelector('.dmux-preview-marker')){const marker=node('p','dmux-preview-marker','PRIVATE PREVIEW · Synthetic records only');marker.setAttribute('role','note');el('main').prepend(marker);}
  const builtins={dashboard:renderOverview,orders:legacy.renderOrders,products:legacy.renderCatalogue,'listing-count':legacy.renderListingCount,inventory:legacy.renderListingCount,categories:p=>renderTaxonomy(p,'categories'),brands:p=>renderTaxonomy(p,'brands'),customers:legacy.renderBuyers,discounts:renderDiscounts,analytics:legacy.renderReports,returns:legacy.renderReturns,content:renderHomeContent,banners:p=>renderHomeContent(p,true),'page-visits':legacy.renderTraffic,images:legacy.renderLibrary,settings:renderStoreSettings,account:renderAccount,staff:renderStaff,audit:legacy.renderAudit,backup:renderBackup};
  const active=tab,renderer=modules[active]||builtins[active]||((parent)=>renderSimpleControl(parent,active));
  const failed=error=>{if(current!==epoch||!view.isConnected)return;view.replaceChildren(window.DMAdminUX.stateView({type:'error',title:'This workspace could not load',description:error.message,onRetry:()=>render()}));notice(error.message,true);};
  const finished=()=>{if(current!==epoch||!view.isConnected)return;panel.setAttribute('aria-busy','false');window.DMAdminUX?.afterRender({view:active,account:state.account});if(!modules[active])window.DMAdminCatalogue?.enhanceMediaSelectors(view);document.dispatchEvent(new CustomEvent('dm:admin-render',{detail:{view:active}}));};
  try{Promise.resolve(modules[active]?renderer(view,legacy):renderer(view)).catch(failed).finally(finished);}catch(error){failed(error);finished();}
 };
 window.addEventListener('popstate',async()=>{
  const requested=new URLSearchParams(location.search).get('view')||'dashboard';
  if(!canView(requested)){history.pushState(null,'',settledUrl);return;}
  if(dirty){const discard=await window.DMAdminUX.confirm({title:'Unsaved changes',description:'Discard this unsaved edit and open another workspace?',confirmLabel:'Discard changes',destructive:true});if(!discard){history.pushState(null,'',settledUrl);return;}}
  for(const dialog of document.querySelectorAll('dialog[open]')){dialog.dispatchEvent(new Event('dm:admin-discard'));dialog.close();}
  tab=requested;draft=null;dirty=false;render();
 });
 document.addEventListener('dm:admin-locale',()=>{if(state.account&&!dirty)render();});
 window.DMAdminUX?.init({view:tab,account:state.account});
 window.DMAdminOrders?.install();
 if(state.account){prepareAccess();if(!el('workspace').hidden)render();}
})();
