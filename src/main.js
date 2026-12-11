'use strict';
const get=id=>document.getElementById(id);
const data=window.dmAssets || JSON.parse(get('assets').textContent);
const heroProducts=[
 {id:'timeme',name:'GMT-Master II',tone:'#d8d7cd',finish:['Coke · Black & red','كوك · أسود وأحمر'],description:['A black dial with a two-tone 24-hour bezel and a magnified date at three o’clock.','ميناء أسود مع إطار ثنائي اللون بتدريج ٢٤ ساعة ونافذة تاريخ مكبّرة عند الثالثة.'],band:['Five-row silver-tone bracelet','سوار فضيّ اللون من خمسة صفوف'],dial:['Black, with a date window','أسود مع نافذة للتاريخ'],origin:'49% 48%'},
 {id:'juste',name:'JustDate',tone:'#d5dce1',finish:['Midnight Blue','أزرق ليلي'],description:['A ridged bezel catches the light around a midnight-blue dial and a silver-tone bracelet.','إطار محزّز يلتقط الضوء حول ميناء أزرق ليلي وسوار فضيّ اللون.'],band:['Silver-tone links','وصلات فضيّة اللون'],dial:['Midnight blue','أزرق ليلي'],origin:'50% 48%'},
 {id:'forma',name:'Crash',tone:'#ded5bd',finish:['Gold & onyx black','ذهبي وأسود'],description:['An asymmetric gold-tone case sweeps around a black dial with elongated Roman numerals.','تلتف العلبة الذهبية غير المتماثلة حول ميناء أسود بأرقام رومانية ممدودة.'],band:['Gold-tone textured links','وصلات ذهبية اللون ذات ملمس بارز'],dial:['Black with Roman numerals','أسود بأرقام رومانية'],origin:'50% 49%'},
 {id:'rettangolo',name:'Tank Française',tone:'#d2d4cf',finish:['Silver & ivory','فضّي وعاجي'],description:['Dark Roman numerals frame an ivory-tone dial inside a long, rectangular silver-tone case.','أرقام رومانية داكنة تحيط بميناء عاجي اللون داخل علبة مستطيلة فضيّة اللون.'],band:['Silver-tone links','وصلات فضيّة اللون'],dial:['Rectangular, ivory tone','مستطيل بلون عاجي'],origin:'52% 48%'},
 {id:'fleur',name:'Sweet Alhambra',tone:'#e7d8d2',finish:['Blush & gold','وردي وذهبي'],description:['A flower-shaped pink dial meets a textured gold-tone edge and a rose-coloured strap.','ميناء وردي على شكل زهرة تحيط به حافة ذهبية اللون ويتصل به حزام وردي.'],band:['Rose-coloured strap','حزام وردي اللون'],dial:['Floral, blush pink','زهري الشكل بلون وردي'],origin:'50% 53%'}
];
const products=data.catalogue.products.map(item=>({...heroProducts.find(original=>original.id===item.id),...item,finish:item.finish||item.variants[firstListedVariant(item)].dial}));
const views = buildWatchViews(data, heroProducts);
const heroDials = createWatchHero(views);
const portable = location.protocol === 'file:';
const slugs = Object.fromEntries(products.map(item=>[item.id,item.slug]));
const words = {
 ...editorialWords,
 menu:['Menu','القائمة'],about:['About','عن العلامة'],contact:['Contact','تواصل معنا'],faq:['FAQs','الأسئلة الشائعة'],delivery:['Delivery & payment','التوصيل والدفع'],returns:['Returns & exchanges','الإرجاع والاستبدال'],watchCare:['Watch care','العناية بالساعة'],privacy:['Privacy','الخصوصية'],explore:['Explore','استكشف'],clientCare:['Client care','خدمة العملاء'],policies:['Policies','السياسات'],openWhatsApp:['Open WhatsApp','افتح واتساب'],
 skip:['Skip to content','انتقل إلى المحتوى'],collection:['Collection','المجموعة'],cart:['Cart','السلة'],yourCart:['Your cart','سلتك'],
 watchDetails:['Watch details','تفاصيل الساعة'],bezel:['Bezel','الإطار'],dial:['Dial','الميناء'],strap:['Bracelet / strap','السوار أو الحزام'],
 viewWatch:['View watch','عرض الساعة'],
 viewCollection:['Discover the collection','اكتشف المجموعة'],
 add:['Add to cart','أضف إلى السلة'],viewCart:['View cart','عرض السلة'],added:['Added','تمت الإضافة'],enquire:['WhatsApp enquiry','استفسار واتساب'],
 previewTerms:['Client preview · Price and availability to be confirmed.','معاينة للعميل · السعر والتوافر بانتظار التأكيد.'],
 also:['More from the collection','من المجموعة أيضاً'],client:['Client preview','معاينة للعميل'],full:['Photograph','الصورة'],three:['Interactive 3D','عرض ثلاثي الأبعاد'],
 loading:['Loading 3D…','جارٍ تحميل النموذج…'],failed:['The photograph is displayed while the 3D view is unavailable.','تظهر الصورة الأصلية عند تعذّر العرض ثلاثي الأبعاد.'],
 orbit:['Drag to rotate. Case and clasp dimensions are estimated.','اسحب للتدوير. أبعاد العلبة والمشبك تقديرية.'],
 empty:['Your cart is empty.','سلتك فارغة.'],remove:['Remove','إزالة'],continueShopping:['Continue shopping','متابعة التسوق'],
 checkout:['Preview checkout','معاينة إتمام الطلب'],cod:['Cash on delivery','الدفع عند الاستلام'],
 terms:['Kuwait delivery · Staff review before confirmation.','التوصيل داخل الكويت · يراجع الموظفون الطلب قبل تأكيده.'],
 previewOrder:['Preview order request','معاينة طلب الشراء'],demo:['This is a local order preview.','هذه معاينة محلية لطلب الشراء.'],
 done:['Order preview','معاينة الطلب'],pending:['Pending staff review','بانتظار مراجعة الموظفين'],
 doneText:['Customers requesting cash on delivery would see this review stage.','تظهر هذه المرحلة للعميل بعد طلب الدفع عند الاستلام.'],
 close:['Close','إغلاق'],textMsg:['Enquiry message','رسالة الاستفسار'],draft:['A draft enquiry for the Kuwait store.','مسودة استفسار إلى المتجر في الكويت.'],
 copy:['Copy message','نسخ الرسالة'],copied:['Message copied','نُسخت الرسالة'],manual:['Select the draft and copy it.','حدّد الرسالة وانسخها.'],
 quantity:['Quantity','الكمية'],storage:['Your cart is available for this visit.','سلتك متاحة خلال هذه الزيارة.']
};
Object.assign(words,commerceWords);
let ar=false;
try {ar=localStorage.getItem('dm.language')==='ar'} catch {}
let page=readPage(), featured=page.productId || 'juste';
let mode='full',galleryVersion=0,library,meshURL,envURL;
let modal='',expiry,lastOrigin,cartRenderVersion=0,addedTimer;
let memoryCart=[];
const cartKey='dm.cart.v1',reduce=matchMedia('(prefers-reduced-motion:reduce)');
const tr=key=>words[key][Number(ar)],str=pair=>pair[Number(ar)];
const product=()=>products.find(item=>item.id===featured),photo=item=>data[item.id]||cataloguePhoto(item);
const portrait=(id,index)=>views.has(id)&&index<views.get(id).variants.length?heroDials.portrait(id,index):Promise.resolve(cataloguePhoto(products.find(item=>item.id===id),index));
function html(tag,className,text) {
 const element=document.createElement(tag);
 if(className)element.className=className;
 if(text!==undefined)element.textContent=text;
 return element;
}
function pageLink(type,id,variant) {
 let target;
 if(portable)target=type==='watch'?'#watch/'+id:'#'+type;
 else target=type==='watch'?'/watches/'+slugs[id]:type==='home'?'/':'/'+type;
 if(variant!==undefined)target+='?variant='+variant;
 return target;
}
function readPage() {
 const hash=location.hash.slice(1);
 const route=portable||hash?hash.split('?')[0]||'home':document.documentElement.dataset.page;
 const query=new URLSearchParams(portable||hash?hash.split('?')[1]||'':location.search);
 const value=query.get('variant'),variant=value===null?undefined:Number(value);
 if(route.startsWith('watch/')){
  const id=route.slice(6);
  const item=products.find(item=>item.id===id||slugs[item.id]===id);
  return item?{type:'watch',productId:item.id,variant}:{type:'home'};
 }
 if(route==='watch')return {type:'watch',productId:document.documentElement.dataset.product,variant};
 return {type:['collection','cart',...Object.keys(informationPages)].includes(route)?route:'home',edit:['men','women','gifts'].includes(query.get('edit'))?query.get('edit'):'all'};
}
function animate(element,className='reveal') {
 if(reduce.matches)return;
 element.classList.remove(className);void element.offsetWidth;element.classList.add(className);
}
function readCart() {
 let stored;
 try {stored=sessionStorage.getItem(cartKey)||localStorage.getItem(cartKey)} catch {}
 if(!stored)return memoryCart;
 try {
  const saved=JSON.parse(stored);
  if(saved.version!==1||!Array.isArray(saved.items))return [];
  return saved.items.filter(item=>{
   const view=products.find(product=>product.id===item.productId);
   return view&&Number.isInteger(item.variant)&&item.variant>=0&&item.variant<view.variants.length&&view.variants[item.variant].active!==false&&
     Number.isInteger(item.quantity)&&item.quantity>0&&item.quantity<=99;
  });
 } catch {return []}
}
function saveCart(items) {
 memoryCart=items;
 const stored=JSON.stringify({version:1,items});
 try {localStorage.setItem(cartKey,stored);sessionStorage.removeItem(cartKey)}
 catch {
  try {sessionStorage.setItem(cartKey,stored)}
  catch {get('announce').textContent=tr('storage')}
 }
 updateCartCount();
}
function updateCartCount() {
 const quantity=readCart().reduce((count,item)=>count+item.quantity,0);
 document.querySelectorAll('.cart-count').forEach(element=>element.textContent=quantity?' ('+quantity+')':'');
}
function catalogueItem(item,related=false,onWrist=false) {
 const link=html('a',related?'related-item':'collection-watch');
 link.href=pageLink('watch',item.id);link.dataset.product=item.id;
 const image=html('img');image.src=onWrist?data.editorial['model-'+item.id]||cataloguePhoto(item):cataloguePhoto(item);image.alt=item.name;image.loading='lazy';image.width=400;image.height=600;
 if(onWrist)image.dataset.campaign='true';
 const name=html('h3','',item.name);name.lang='en';name.dir='ltr';
 const caption=html('div','watch-caption');caption.append(name,html('p','',str(item.finish)));
 if(!related){
  const action=html('span','collection-action',tr('viewWatch'));
  const arrow=html('span','collection-arrow','↗');arrow.setAttribute('aria-hidden','true');
  action.append(arrow);caption.append(action);
  link.setAttribute('aria-label',tr('viewWatch')+' · '+item.name);
 }
 link.append(image,caption);
 if(!onWrist&&(item.id==='juste'||item.id==='fleur')){
  heroDials.portrait(item.id,0).then(src=>{if(image.isConnected)image.src=src}).catch(()=>{});
 }
 return link;
}
function feature() {
 const item=product();
 get('hero').dataset.watch=item.id;get('hero-name').textContent=item.name;
 get('hero-img').src=photo(item);get('hero-img').alt=item.name+' · '+str(item.finish);get('hero-img').dataset.slug=item.id;
 get('add-cart').disabled=true;
 heroDials.show(item,ar,page.variant);
}
function setPage(initial=false) {
 page=readPage();featured=page.productId||(products.find(item=>item.id==='juste')||products.find(item=>views.has(item.id))||products[0])?.id;
 const watchPage=(page.type==='home'||page.type==='watch')&&views.has(featured);
 document.documentElement.dataset.page=page.type;
 document.documentElement.classList.toggle('catalogue-product',page.type==='watch'&&!views.has(featured));
 get('hero').hidden=!watchPage;get('collection-page').hidden=page.type!=='collection';
 get('home-collection').hidden=page.type!=='home';
 get('home-editorial').hidden=page.type!=='home';
 get('cart-page').hidden=page.type!=='cart';get('detail').hidden=page.type!=='watch'||!views.has(featured);
 get('shop-detail').hidden=page.type!=='watch';
 get('shop-detail').classList.toggle('without-hero',!watchPage);
 const information=Object.hasOwn(informationPages,page.type);
 get('info-page').hidden=!information;
 if(information)get('info-page').replaceChildren(renderInformationPage(page.type,{arabic:ar,assets:data,href:pageLink,portrait}));
 if(watchPage)feature();
 if(page.type==='home'){
  get('home-watches').replaceChildren(...heroProducts.map(item=>products.find(product=>product.id===item.id)).filter(Boolean).map(item=>catalogueItem(item)));
  get('fact-model-count').textContent=String(products.length).padStart(2,'0');
  get('fact-finish-count').textContent=String(products.find(item=>item.id==='timeme')?.variants.length||0).padStart(2,'0');
  renderAplus(get('home-aplus'));
  const stories=renderEditorialPage('magazine',{arabic:ar,assets:data,href:pageLink}).querySelector('.magazine-grid');
  for(const heading of stories.querySelectorAll('h2')){const h3=html('h3','',heading.textContent);heading.replaceWith(h3)}
  get('home-stories').replaceChildren(...[...stories.children].slice(0,3));
 }
 if(page.type==='collection'){
  get('catalogue-edit').value=page.edit||'all';renderCollection();
 }
 if(page.type==='watch'){
  if(views.has(featured))renderDetails();
  renderShopProduct();
 }
 if(page.type==='cart')renderCart();
 if(!watchPage){
  galleryVersion++;get('interactive').replaceChildren();
  document.documentElement.style.setProperty('--hero-tone','#102e43');
 }
 document.title=(page.type==='watch'?product().name:page.type==='home'?'The watch collection':information?str(informationPages[page.type].title):tr(page.type))+' | Diamond Milano';
 updateCartCount();window.scrollTo({top:0,behavior:'instant'});
 updateHeader();
 if(!initial){
  const heading=watchPage?get('hero-name'):page.type==='watch'?get('shop-title'):information?get('info-title'):get(page.type+'-title');
  heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
 }
}
function updateHeader(){const hero=get('hero');document.documentElement.classList.toggle('past-hero',hero.hidden||scrollY>hero.offsetHeight-100)}
window.addEventListener('scroll',updateHeader,{passive:true});
function localize(initial=false) {
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';
 get('lang').textContent=ar?'English':'العربية';get('lang').lang=ar?'en':'ar';
 document.querySelectorAll('[data-t]').forEach(element=>element.textContent=tr(element.dataset.t));
 document.querySelectorAll('[data-link]').forEach(link=>link.href=pageLink(link.dataset.link));
 document.querySelectorAll('[data-edit]').forEach(link=>link.href=collectionLink(link.dataset.edit));
 document.querySelectorAll('[data-store-whatsapp]').forEach(link=>{const number=link.dataset.storeWhatsapp==='secondary'?data.store.whatsappAlternates?.[0]?.number:data.store.whatsapp;if(number)link.href='https://wa.me/'+number;});
 document.querySelectorAll('[data-store-phone]').forEach(link=>link.href='tel:+'+data.store.phone);
 document.querySelectorAll('[data-watch-link]').forEach(link=>link.href=pageLink('watch',link.dataset.watchLink));
 document.querySelectorAll('[data-editorial]').forEach(image=>{image.src=data.editorial[image.dataset.editorial];image.alt=tr(image.dataset.alt)});
 get('shop-options').setAttribute('aria-label',tr('photographedFinishes'));
 get('close').setAttribute('aria-label',tr('close'));get('site-menu').querySelector('summary').setAttribute('aria-label',tr('menu'));setPage(initial);
 document.querySelectorAll('[data-link]').forEach(link=>{
  if(link.dataset.link===page.type)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 });
 if(modal)openModal(modal);
}
function setGallery(v){
 const mark=++galleryVersion;mode=v;
 const area=get('product-picture');area.dataset.view=v;get('product-img').hidden=false;
 get('interactive').replaceChildren();document.querySelectorAll('[data-view-choice]').forEach(b=>{const on=b.dataset.viewChoice===v;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 if(v!=='3d')return;
 const viewer=document.createElement('model-viewer');viewer.alt=(ar?'نموذج تفاعلي لساعة ':'Interactive model of ')+product().name+' · Coke';viewer.setAttribute('camera-controls','');
 viewer.setAttribute('touch-action','pan-y');viewer.setAttribute('interaction-prompt','none');viewer.setAttribute('camera-orbit','0deg 88deg 132%');viewer.setAttribute('shadow-intensity','.35');
 const note=html('p','loading-view',tr('loading'));note.setAttribute('role','status');get('interactive').append(viewer,note);
 const fail=()=>{if(mark!==galleryVersion)return; setGallery('full');get('interactive').append(html('p','loading-view',tr('failed')))};
 viewer.addEventListener('error',fail,{once:true});viewer.addEventListener('load',()=>{if(mark!==galleryVersion)return;get('product-img').hidden=true;note.textContent=tr('orbit')},{once:true});
 (async()=>{try{
   if (!data.library) Object.assign(data,(await import(data.viewerFile)).default);
   library??=import(blobURL(data.library,'text/javascript'));await library;if(mark!==galleryVersion)return;
   meshURL??=blobURL(data.mesh,'model/gltf-binary');envURL??=blobURL(data.environment,'application/octet-stream')+'#.hdr';
   viewer.environmentImage=envURL;viewer.src=meshURL;
 }catch{library=undefined;fail()}})();
}
function blobURL(s,mime){return URL.createObjectURL(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:mime}))}

function renderDetails() {
 const item=product();
 get('product-desc').textContent=str(item.description);get('product-img').src=photo(item);
 get('product-img').alt=item.name+' · '+str(item.finish);get('product-gallery').hidden=item.id!=='timeme';
 get('product-picture').style.setProperty('--tone',item.tone);
 const modes=[['full','full']];
 if(item.id==='timeme')modes.push(['3d','three']);
 get('gallery-options').replaceChildren(...modes.map(([value,key])=>{
  const button=html('button','',tr(key)+(value==='3d'?' · Coke':''));
  button.dataset.viewChoice=value;return button;
 }));
 get('related').replaceChildren(...products.filter(other=>other.id!==item.id).slice(0,4).map(other=>catalogueItem(other,true)));
 setGallery('full');syncSelectedWatch();
}
function syncSelectedWatch() {
 if(page.type!=='home'&&page.type!=='watch'||!views.has(featured))return;
 const ready=get('juste-stage').dataset.ready==='true';
 const visible=product(),selected=Number(get('juste-stage').dataset.finish)||0;
 for(const [index,button] of [...get('juste-swatches').children].entries())button.hidden=visible.variants[index]?.active===false;
 get('add-cart').disabled=!ready||visible.variants[selected]?.active===false||visible.variants[selected]?.stock===0;
 if(page.type!=='watch'||!ready)return;
 const item=product(),chosen=heroDials.selection();
 get('product-img').src=chosen.image;get('product-img').alt=item.name+' · '+str(chosen.finish);
 const rows=[['dial',item.dial],['strap',item.band]];
 if(item.id==='timeme')rows.unshift(['bezel',chosen.finish]);
 get('spec').replaceChildren(...rows.map(([key,value])=>{
  const row=html('div');row.append(html('dt','',tr(key)),html('dd','',str(value)));return row;
 }));
 if(mode==='3d'&&chosen.index!==0)setGallery('full');
}
function renderCart() {
 const version=++cartRenderVersion,items=readCart(),container=get('cart-items');
 container.replaceChildren();get('cart-actions').hidden=items.length===0;
 if(!items.length){container.append(html('p','empty-cart',tr('empty')));return}
 for(const item of items){
  const watch=products.find(product=>product.id===item.productId);
  const finish=watch.variants[item.variant].dial;
  const row=html('article','cart-item'),link=html('a','cart-watch');
  link.href=pageLink('watch',item.productId,item.variant);
  const image=html('img');image.alt=watch.name+' · '+str(finish);image.width=120;image.height=170;link.append(image);
  const copy=html('div','cart-copy'),name=html('h2','',watch.name);name.lang='en';name.dir='ltr';
  const quantity=html('input','cart-quantity');quantity.type='number';quantity.min='1';quantity.max='99';quantity.step='1';quantity.inputMode='numeric';quantity.value=item.quantity;quantity.setAttribute('aria-label',tr('quantity')+' · '+watch.name);
  quantity.addEventListener('change',()=>{const value=Number(quantity.value);if(!Number.isInteger(value)||value<1||value>99){quantity.value=item.quantity;quantity.reportValidity();return;}saveCart(readCart().map(line=>line.productId===item.productId&&line.variant===item.variant?{...line,quantity:value}:line));renderCart()});
  copy.append(name,html('p','',str(finish)),html('p','small',watch.variants[item.variant].sku),html('p','small',finishPrice(watch.variants[item.variant])),quantity);
  const remove=html('button','remove',tr('remove'));remove.dataset.remove=item.productId+':'+item.variant;
  remove.setAttribute('aria-label',tr('remove')+' '+watch.name+' · '+str(finish));
  row.append(link,copy,remove);container.append(row);
  portrait(item.productId,item.variant).then(src=>{
   if(version===cartRenderVersion&&image.isConnected)image.src=src;
  }).catch(()=>image.replaceWith(html('span','cart-photo-fallback',watch.name)));
 }
 const priced=items.every(line=>products.find(product=>product.id===line.productId).variants[line.variant].price!=null);
 if(priced){const total=items.reduce((sum,line)=>sum+Math.round(Number(products.find(product=>product.id===line.productId).variants[line.variant].price)*1000)*line.quantity,0);container.append(html('p','cart-subtotal',(ar?'المجموع قبل التوصيل: ':'Items subtotal: ')+'KWD '+(total/1000).toFixed(3)));}
}
function addToCart() {
 const item=product(),chosen=heroDials.selection(),items=readCart().map(item=>({...item}));
 if(item.variants[chosen.index]?.active===false||item.variants[chosen.index]?.stock===0)return;
 const line=items.find(line=>line.productId===item.id&&line.variant===chosen.index);
 if(line)line.quantity=Math.min(99,line.quantity+1);
 else items.push({productId:item.id,variant:chosen.index,quantity:1});
 saveCart(items);clearTimeout(addedTimer);get('add-cart').textContent=tr('added');
 get('announce').textContent=item.name+' · '+str(chosen.finish)+' · '+tr('added');
 addedTimer=setTimeout(()=>get('add-cart').textContent=tr('add'),1600);
}
function openModal(which) {
 const dialog=get('drawer');clearTimeout(expiry);dialog.classList.remove('leaving');modal=which;
 if(!dialog.open){lastOrigin=document.activeElement;dialog.showModal();document.body.style.overflow='hidden'}
 get('drawer-title').textContent=tr(which==='enquiry'?'enquire':which==='done'?'done':'checkout');
 const content=get('drawer-content');content.replaceChildren();
 const button=(key,action)=>{const node=html('button','button dark wide',tr(key));node.dataset.act=action;return node};
 if(which==='enquiry'){
  const item=product(),chosen=heroDials.selection(),draft=html('textarea');draft.id='draft';draft.rows=4;draft.setAttribute('aria-label',tr('textMsg'));
  draft.value=ar?'مرحباً دايموند ميلانو، أود الاستفسار عن '+item.name+' ('+str(chosen.finish)+') والتوصيل داخل الكويت.':'Hello Diamond Milano, could you confirm the Kuwait price and availability of '+item.name+' in '+str(chosen.finish)+'?';
  const status=html('p','small');status.id='copy-status';status.setAttribute('role','status');
  content.append(html('p','',tr('draft')),draft,button('copy','copy'),status);
  const number=String(data.store?.whatsapp||'').replace(/\D/g,'');
  if(/^[1-9]\d{7,14}$/.test(number)){
   const whatsapp=html('a','button ghost wide',tr('openWhatsApp'));
   const update=()=>whatsapp.href='https://wa.me/'+number+'?text='+encodeURIComponent(draft.value);
   whatsapp.target='_blank';whatsapp.rel='noopener noreferrer';update();draft.addEventListener('input',update);content.append(whatsapp);
  }
 } else if(which==='checkout'){
  renderCheckout(content);
 } else {
  content.append(html('p','',tr('pending')),html('p','small',tr('doneText')),html('p','small',tr('demo')),button('close','close'));
 }
 get('close').focus({preventScroll:true});
}
function closeModal() {
 const dialog=get('drawer');if(!dialog.open)return;
 dialog.classList.add('leaving');clearTimeout(expiry);
 expiry=setTimeout(()=>{
  dialog.close();dialog.classList.remove('leaving');document.body.style.overflow='';modal='';orderDraft={};orderReference='';orderRequestKey='';
  lastOrigin?.focus({preventScroll:true});
 },reduce.matches?0:170);
}
function refreshPhotograph(id,src) {
 data[id]=src;
 document.querySelectorAll('a[data-product="'+id+'"] img:not([data-campaign])').forEach(image=>image.src=src);
 if(featured===id)get('hero-img').src=src;
}
window.addEventListener('photo-ready',event=>refreshPhotograph(event.detail.id,event.detail.src));
window.addEventListener('juste-ready',event=>refreshPhotograph('juste',event.detail));
document.addEventListener('watch-variant',syncSelectedWatch);
document.addEventListener('watch-variant',()=>{if(!shopFinishExplicit&&page.type==='watch'&&views.has(featured))renderShopProduct(heroDials.selection().index)});
window.addEventListener('storage',event=>{
 if(event.key!==cartKey)return;
 updateCartCount();if(page.type==='cart')renderCart();
});
window.addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 updateCartCount();
 if(page.type==='cart')renderCart();
});
get('lang').addEventListener('click',()=>{
 ar=!ar;try{localStorage.setItem('dm.language',ar?'ar':'en')}catch{}
 localize();
});
const menu=get('site-menu');
 document.addEventListener('click',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
get('close').addEventListener('click',closeModal);
get('drawer').addEventListener('cancel',event=>{event.preventDefault();closeModal()});
get('catalogue-search').addEventListener('input',renderCollection);
get('catalogue-edit').addEventListener('change',renderCollection);
get('catalogue-view').addEventListener('change',renderCollection);
document.addEventListener('click',async event=>{
 const button=event.target.closest('button');if(!button)return;
 if(button.dataset.finish!==undefined){shopFinishExplicit=true;renderShopProduct(Number(button.dataset.finish));if(!portable)history.replaceState(null,'',pageLink('watch',featured,shopSelected));return;}
 if(button.dataset.photo){get('shop-photo').src=data.catalogue.images[button.dataset.photo];get('shop-thumbnails').querySelectorAll('button').forEach(node=>node.setAttribute('aria-pressed',String(node===button)));return;}
 if(button.dataset.viewChoice){setGallery(button.dataset.viewChoice);return}
 if(button.dataset.remove){
  const key=button.dataset.remove;
  saveCart(readCart().filter(item=>item.productId+':'+item.variant!==key));renderCart();return;
 }
 switch(button.dataset.act){
  case 'add':addToCart();break;
  case 'add-photographed':addPhotographedWatch();break;
  case 'order-photographed':addPhotographedWatch(true);break;
  case 'enquire':openModal('enquiry');break;
  case 'checkout':openModal('checkout');break;
  case 'done':openModal('done');break;
  case 'close':closeModal();break;
  case 'copy':{
   const draft=get('draft');
   try{await navigator.clipboard.writeText(draft.value);get('copy-status').textContent=tr('copied')}
   catch{draft.select();get('copy-status').textContent=tr('manual')}
   break;
  }
 }
});
window.addEventListener('hashchange',()=>{
 if(!portable)return;
 if(modal)closeModal();window.dmFinishOpening?.();localize();
 if((page.type==='home'||page.type==='watch')&&!reduce.matches){
  document.documentElement.classList.add('dm-intro');openHero();
 }else document.documentElement.dataset.opening='inactive';
});
if(!portable&&location.hash){
 const legacy=readPage();location.replace(pageLink(legacy.type,legacy.productId,legacy.variant));
}else localize(true);
