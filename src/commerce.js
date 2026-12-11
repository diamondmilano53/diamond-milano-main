'use strict';
const commerceWords={
 fourBezelsCopy:['Photographed finishes. A different perspective.','ألوان مصوّرة. منظور مختلف.'],
 men:['Men','رجال'],women:['Women','نساء'],gifts:['Gift Ideas','أفكار هدايا'],straps:['Straps','الأساور'],brand:['Brand','العلامة'],service:['Customer Service','خدمة العملاء'],salesTerms:['Conditions of sale','شروط البيع'],
 allDesigns:['All designs','كل التصاميم'],searchWatches:['Search the collection','ابحث في المجموعة'],searchHint:['Name, reference or finish','الاسم أو المرجع أو اللون'],designs:['designs','تصميماً'],noMatches:['No watches match. Try another search or edit.','لا توجد ساعات مطابقة. جرّب بحثاً أو تصنيفاً آخر.'],
 collectionView:['View','العرض'],productPhotos:['Product photos','صور المنتج'],onTheWrist:['On the wrist','على المعصم'],
 onWristNote:['AI-created on-the-wrist styling. Each product page includes the supplied watch photographs.','صور تنسيق على المعصم منشأة بالذكاء الاصطناعي. تتضمّن صفحة كل منتج صور الساعة المقدّمة.'],
 collectionIntro:['Discover the details. Find the design that feels like you.','اكتشف التفاصيل. واختر التصميم الذي يعبّر عنك.'],
 photographedFinishes:['Photographed finishes','الألوان المصوّرة'],selectedFinish:['Selected finish','اللون المختار'],photoGallery:['Photograph gallery','معرض الصور'],reference:['Reference','المرجع'],
 priceOnRequest:['Price and availability on WhatsApp','السعر والتوافر عبر واتساب'],previewTerms:['Stock, final KWD price and delivery charges are confirmed on WhatsApp before payment.','يُؤكّد المخزون والسعر النهائي بالدينار ورسوم التوصيل عبر واتساب قبل الدفع.'],
 quantity:['Quantity','الكمية'],add:['Add to cart','أضف إلى السلة'],orderNow:['Order this watch','اطلب هذه الساعة'],checkout:['Continue to order','متابعة الطلب'],
 detailsFirst:['Your details','بياناتك'],orderIntro:['Tell us where to deliver. Review your request, then send it on WhatsApp to confirm availability and arrange payment.','أدخل عنوان التوصيل. راجع طلبك، ثم أرسله عبر واتساب لتأكيد التوافر وترتيب الدفع.'],
 fullName:['Full name','الاسم الكامل'],phone:['WhatsApp / phone number','رقم الهاتف أو واتساب'],email:['Email (optional)','البريد الإلكتروني (اختياري)'],country:['Country','الدولة'],city:['Governorate / city','المحافظة أو المدينة'],area:['Area','المنطقة'],block:['Block / district','القطعة أو الحي'],street:['Street','الشارع'],building:['Building / house number','رقم المبنى أو المنزل'],floor:['Floor (optional)','الطابق (اختياري)'],unit:['Apartment / unit (optional)','الشقة أو الوحدة (اختياري)'],postal:['Postal code (optional)','الرمز البريدي (اختياري)'],notes:['Landmark / delivery notes (optional)','معلم قريب أو ملاحظات التوصيل (اختياري)'],
 consent:['I agree to save this order request with Diamond Milano and share these details and my selected watches through WhatsApp.','أوافق على حفظ طلب الشراء لدى دايموند ميلانو ومشاركة هذه البيانات والساعات المختارة عبر واتساب.'],
 orderPrivacy:['Your details are saved with your order request for the store to manage delivery. They are not saved in browser storage.','تُحفظ بياناتك مع طلب الشراء لدى المتجر لإدارة التوصيل، ولا تُحفظ في تخزين المتصفح.'],
 requiredNote:['Fields marked * are required.','الحقول المميّزة بعلامة * مطلوبة.'],reviewOrder:['Review order request','مراجعة طلب الشراء'],reviewTitle:['Review your request','راجع طلبك'],
 editDetails:['Edit details','تعديل البيانات'],openOrderWhatsApp:['Open WhatsApp to send','افتح واتساب للإرسال'],requestNotSent:['Your request has not been sent yet. Review the message and press Send in WhatsApp. The store will confirm stock, the price and payment instructions.','لم يُرسل طلبك بعد. راجع الرسالة واضغط إرسال في واتساب. سيؤكّد المتجر المخزون والسعر وتعليمات الدفع.'],
 alternateOrderWhatsApp:['Or use our second WhatsApp contact','أو استخدم جهة اتصال واتساب الثانية'],
 longOrder:['For this longer request, copy the full message, open WhatsApp and paste it into the conversation.','لهذا الطلب الطويل، انسخ الرسالة كاملة وافتح واتساب والصقها في المحادثة.'],
 invalidField:['Please check this field.','يرجى مراجعة هذا الحقل.'],invalidPhone:['Enter a valid phone number with 8–15 digits.','أدخل رقم هاتف صحيحاً من ٨ إلى ١٥ رقماً.'],emptyOrder:['Add a watch before continuing.','أضف ساعة قبل المتابعة.'],
 aplusHeading:['The details make the difference.','التفاصيل تصنع الفرق.'],aplusEyebrow:['A closer look','نظرة أقرب'],
 dialCharacter:['Dial character','شخصية الميناء'],dialCopy:['Colour, texture and a different point of view.','لون وملمس ومنظور مختلف.'],dialBody:['Compare the photographed dial finishes on each product page. The selected photograph and reference code identify the finish included in your WhatsApp request.','قارن ألوان الميناء المصوّرة في صفحة كل منتج. تحدّد الصورة المختارة ورمز المرجع اللون المطلوب في رسالة واتساب.'],
 sculpturalForm:['Sculptural form','شكل منحوت'],formCopy:['A silhouette that speaks for itself.','تصميم يعبّر عن نفسه.'],formBody:['Round, square, rectangular, floral or asymmetric: explore the outline from more than one angle before choosing. Product photographs show the available designs.','دائري أو مربع أو مستطيل أو زهري أو غير متماثل: استكشف الشكل من أكثر من زاوية قبل الاختيار. تعرض صور المنتجات التصاميم المتاحة.'],
 braceletFinish:['Bracelet & strap','السوار والحزام'],braceletCopy:['The finishing touch to your everyday style.','اللمسة الأخيرة لإطلالتك اليومية.'],braceletBody:['Explore the visible bracelet and strap finishes. Ask the store to confirm fit, sizing, materials and any adjustment options before payment.','استكشف ألوان الأساور والأحزمة الظاهرة. اطلب من المتجر تأكيد المقاس والخامات وخيارات التعديل قبل الدفع.'],
 personalExpression:['Personal expression','تعبير شخصي'],expressionCopy:['Choose the details that feel like you.','اختر التفاصيل التي تشبهك.'],expressionBody:['Save your chosen design and finish to the cart. Your WhatsApp request includes the exact reference, selected colour and quantity so the store can confirm your choice.','أضف التصميم واللون المختارين إلى السلة. يتضمّن طلب واتساب المرجع الدقيق واللون والكمية لتأكيد اختيارك مع المتجر.'],
 aplusDisclosure:['AI-created collection detail imagery. Product galleries contain the supplied photographs. Specifications and availability are confirmed by the store.','صور تفاصيل المجموعة أُنشئت بالذكاء الاصطناعي. تتضمّن معارض المنتجات الصور المقدّمة. يؤكّد المتجر المواصفات والتوافر.'],
 footerBrand:['Brand','العلامة'],footerServices:['Services','الخدمات'],footerLegal:['Legal','المعلومات القانونية'],footerHelp:['Help and contacts','المساعدة والتواصل'],commitments:['Our commitments','التزاماتنا'],
 personalHelp:['Personal assistance','مساعدة شخصية'],confirmFinishes:['Photographed finishes','ألوان مصوّرة'],whatsAppPayment:['Payment on WhatsApp','الدفع عبر واتساب'],careGuidance:['Watch care guidance','إرشادات العناية'],callUs:['Call us','اتصل بنا'],whatsapp2:['WhatsApp · India','واتساب · الهند'],
 footerPreview:['Prices, availability and payment are confirmed directly with the store.','تُؤكّد الأسعار والتوافر والدفع مباشرة مع المتجر.']
};
let shopSelected=0,shopProductId='',shopFinishExplicit=false,orderDraft={},orderReference='',orderRequestKey='';
const firstListedVariant=item=>Math.max(0,item.variants.findIndex(variant=>variant.active!==false));
const catalogueVariant=(item,index)=>item.variants[index];
const cataloguePhoto=(item,index=firstListedVariant(item))=>data.catalogue.images[catalogueVariant(item,index).images[0]];
function collectionLink(edit='all'){
 const href=pageLink('collection');return edit==='all'?href:href+'?edit='+encodeURIComponent(edit);
}
function renderCollection(){
 const query=(get('catalogue-search').value||'').trim().toLocaleLowerCase();
 const edit=get('catalogue-edit').value;
 get('catalogue-view-note').hidden=get('catalogue-view').value!=='wrist';
 const matches=products.filter(item=>(edit==='all'||edit==='gifts'||item.category===edit||item.category==='unisex')&&
  (item.name+' '+item.sku+' '+item.variants.map(variant=>variant.dial.join(' ')).join(' ')).toLocaleLowerCase().includes(query));
 get('collection-watches').replaceChildren(...matches.map(item=>catalogueItem(item,false,get('catalogue-view').value==='wrist')));
 get('collection-result').textContent=matches.length+' '+tr('designs');
 get('collection-empty').hidden=matches.length>0;
}
function renderShopProduct(preferred){
 const item=product();
 if(shopProductId!==item.id){shopProductId=item.id;shopFinishExplicit=Number.isInteger(page.variant);shopSelected=Number.isInteger(page.variant)&&page.variant>=0&&page.variant<item.variants.length&&item.variants[page.variant].active!==false?page.variant:firstListedVariant(item);}
 if(Number.isInteger(preferred)&&preferred>=0&&preferred<item.variants.length&&item.variants[preferred].active!==false)shopSelected=preferred;
 const variant=catalogueVariant(item,shopSelected);
 get('shop-title').textContent=item.name;get('shop-reference').textContent=tr('reference')+' '+variant.sku;
 get('shop-description').textContent=str(item.description);get('shop-finish').textContent=str(variant.dial);
 const photo=get('shop-photo');photo.src=cataloguePhoto(item,shopSelected);photo.alt=item.name+' · '+str(variant.dial);
 get('shop-options').replaceChildren(...item.variants.map((option,index)=>{
  if(option.active===false)return null;
  const button=html('button','finish-option',str(option.dial));button.type='button';button.dataset.finish=index;button.setAttribute('aria-pressed',String(index===shopSelected));return button;
 }).filter(Boolean));
 get('shop-thumbnails').replaceChildren(...variant.images.map((key,index)=>{
  const button=html('button','photo-thumbnail');button.type='button';button.dataset.photo=key;button.setAttribute('aria-label',tr('photoGallery')+' · '+(index+1));button.setAttribute('aria-pressed',String(index===0));
  const image=html('img');image.src=data.catalogue.images[key];image.alt='';image.width=90;image.height=110;image.loading='lazy';button.append(image);return button;
 }));
 get('shop-quantity').value='1';
 document.querySelector('.shop-price-note').textContent=finishPrice(variant);
 for(const button of document.querySelectorAll('.shop-actions button'))button.disabled=variant.stock===0;
 const notes=get('shop-product-notes');notes.replaceChildren();
 for(const [label,value] of [[tr('reference'),item.sku],[tr('selectedFinish'),str(variant.dial)],[tr('photographedFinishes'),String(item.variants.length)]]){
  const row=html('div');row.append(html('dt','',label),html('dd','',value));notes.append(row);
 }
 renderModelPresentation(get('model-presentation'),item);
 renderAplus(get('product-aplus'),item);
 for(const button of document.querySelectorAll('[data-act="order-photographed"],[data-act="add-photographed"]'))button.disabled=variant.stock===0;
}
function renderAplus(container,item){
 if(item){renderFinishAplus(container,item);return;}
 const cards=[['dial-character','dialCharacter','dialCopy','dialBody'],['sculptural-form','sculpturalForm','formCopy','formBody'],['bracelet-finish','braceletFinish','braceletCopy','braceletBody'],['personal-expression','personalExpression','expressionCopy','expressionBody']];
 container.replaceChildren(...cards.map(([image,title,copy,body])=>{
  const details=html('details','aplus-card');const summary=html('summary');
  const photograph=html('img');photograph.src=item?(image==='sculptural-form'||image==='personal-expression'?data.editorial['model-'+item.id]||cataloguePhoto(item):cataloguePhoto(item,shopSelected)):data.editorial['aplus-'+image];photograph.alt='';photograph.width=1000;photograph.height=1667;photograph.loading='lazy';
  if(item)details.classList.add('product-aplus-card');
  const content=html('div','aplus-card-head');content.append(html('h3','',tr(title)),html('p','',tr(copy)));
  const plus=html('span','aplus-plus','+');plus.setAttribute('aria-hidden','true');summary.append(photograph,content,plus);
  const description=html('div','aplus-card-body');description.append(html('p','',item&&image==='dial-character'?str(item.description)+' '+str(item.variants[shopSelected].dial):item&&image==='sculptural-form'?str(modelEditorialCopy[item.id][1]):tr(body)));details.append(summary,description);return details;
 }));
}
function addPhotographedWatch(order=false){
 const input=get('shop-quantity');if(!input.reportValidity())return;
 const quantity=Number(input.value);if(!Number.isInteger(quantity)||quantity<1||quantity>99)return;
 const item=product(),items=readCart().map(line=>({...line}));
 const selected=item.variants[shopSelected];if(selected.active===false||selected.stock!==null&&selected.stock!==undefined&&quantity>selected.stock){get('shop-added').textContent=ar?'الكمية المختارة غير متوفّرة.':'The selected quantity is unavailable.';return;}
 const line=items.find(line=>line.productId===item.id&&line.variant===shopSelected);
 if(line)line.quantity=Math.min(99,line.quantity+quantity);else items.push({productId:item.id,variant:shopSelected,quantity});
 saveCart(items);get('announce').textContent=item.name+' · '+str(item.variants[shopSelected].dial)+' · '+tr('added');
 if(order)openModal('checkout');else{get('shop-added').textContent=tr('added');setTimeout(()=>{get('shop-added').textContent=''},1800)}
}
const orderFields=[['fullName','name',100,true],['phone','tel',32,true],['email','email',120,false],['country','country-name',60,true],['city','address-level1',80,true],['area','address-level2',80,true],['block','off',40,true],['street','address-line1',120,true],['building','address-line2',60,true],['floor','off',30,false],['unit','off',30,false],['postal','postal-code',20,false],['notes','off',300,false]];
function cleanOrderValue(value){return String(value||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim()}
function validateOrderDetails(details){
 const errors={};
 for(const [key,,limit,required] of orderFields){const value=cleanOrderValue(details[key]);if((required&&value.length<1)||value.length>limit)errors[key]='invalidField';}
 if(cleanOrderValue(details.fullName).length<2)errors.fullName='invalidField';
 const number=cleanOrderValue(details.phone).replace(/[٠-٩]/g,char=>String(char.charCodeAt(0)-1632)).replace(/[۰-۹]/g,char=>String(char.charCodeAt(0)-1776));
 const digits=number.replace(/\D/g,'');
 if(!/^\+?[\d\s().-]+$/.test(number)||digits.length<8||digits.length>15)errors.phone='invalidPhone';
 if(details.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanOrderValue(details.email)))errors.email='invalidField';
 if(details.consent!==true)errors.consent='invalidField';return errors;
}
function formatOrderRequest(details,items,{reference,arabic=false,currency='KWD'}){
 const t=key=>commerceWords[key][Number(arabic)];
 const lines=[arabic?'طلب شراء · دايموند ميلانو':'Diamond Milano · Order request',reference,'',arabic?'الساعات المختارة:':'Selected watches:'];
 for(const item of items)lines.push(item.quantity+' × '+item.name+' | '+item.sku+' | '+item.finish+(item.price!==null&&item.price!==undefined?' | '+currency+' '+Number(item.price).toFixed(3):''));
 if(items.every(item=>item.price!==null&&item.price!==undefined))lines.push((arabic?'المجموع قبل التوصيل: ':'Items subtotal: ')+currency+' '+(items.reduce((sum,item)=>sum+Math.round(Number(item.price)*1000)*item.quantity,0)/1000).toFixed(3));
 lines.push('',arabic?'بيانات العميل والتوصيل:':'Customer and delivery details:');
 for(const [key] of orderFields){const value=cleanOrderValue(details[key]);if(value)lines.push(t(key)+': '+value);}
 lines.push('',arabic?'يرجى تأكيد المخزون والسعر النهائي ('+currency+') ورسوم التوصيل وترتيب الدفع عبر واتساب. لم يتم الدفع بعد.':'Please confirm stock, final price ('+currency+'), delivery charges and payment arrangements on WhatsApp. No payment has been made.');
 return lines.join('\n');
}
function renderCheckout(container){
 if(!readCart().length){container.append(html('p','',tr('emptyOrder')));return;}
 container.append(html('p','order-intro',tr('orderIntro')));
 const form=html('form','order-form');form.id='order-form';form.noValidate=true;
 form.append(html('p','small',tr('requiredNote')));
 const fields=html('div','order-fields');fields.id='order-fields';
 for(const [key,autocomplete,maxLength,required] of orderFields){
  const wrap=html('div','order-field'),label=html('label','',tr(key)+(required?' *':''));label.htmlFor='order-'+key;
  const input=html(key==='notes'?'textarea':'input');input.id='order-'+key;input.name=key;input.autocomplete=autocomplete;input.maxLength=maxLength;input.required=required;
  if(required)input.setAttribute('aria-required','true');
  if(key==='phone'){input.type='tel';input.inputMode='tel';input.dir='ltr';}
  if(key==='email'){input.type='email';input.inputMode='email';input.dir='ltr';}
  if(['block','floor','unit','postal'].includes(key))input.inputMode='text';
  input.value=orderDraft[key]||((key==='country')?(ar?'الكويت':'Kuwait'):'');
  const error=html('span','field-error');error.id='order-'+key+'-error';input.setAttribute('aria-describedby',error.id);wrap.append(label,input,error);fields.append(wrap);
 }
 const privacy=html('p','small',data.backend?tr('orderPrivacy'):(ar?'لا تُحفظ بيانات هذا النموذج في تخزين المتصفح.':'This offline form does not save your details in browser storage.'));privacy.id='order-privacy';
 const label=html('label','order-consent'),check=html('input');check.type='checkbox';check.name='consent';check.id='order-consent';check.required=true;check.checked=orderDraft.consent===true;
 check.setAttribute('aria-describedby','order-privacy');label.append(check,html('span','',tr('consent')));
 const error=html('p','field-error');error.id='order-errors';error.setAttribute('role','alert');
 const submit=html('button','button dark wide',data.backend?(ar?'حفظ ومراجعة الطلب':'Save & review request'):tr('reviewOrder'));submit.type='submit';
 form.append(fields,privacy,label,error,submit);container.append(form);
 form.addEventListener('input',()=>{orderDraft=Object.fromEntries(new FormData(form));orderDraft.consent=check.checked;});
 form.addEventListener('submit',async event=>{
  event.preventDefault();orderDraft=Object.fromEntries(new FormData(form));orderDraft.consent=check.checked;
  const errors=validateOrderDetails(orderDraft);
  for(const [key] of orderFields){const input=form.elements.namedItem(key);input.setAttribute('aria-invalid',String(Boolean(errors[key])));get('order-'+key+'-error').textContent=errors[key]?tr(errors[key]):'';}
  check.setAttribute('aria-invalid',String(Boolean(errors.consent)));error.textContent=Object.keys(errors).length?tr('invalidField'):'';
  if(Object.keys(errors).length){form.elements.namedItem(Object.keys(errors)[0])?.focus();return;}
  let items=readCart().map(line=>{const item=products.find(item=>item.id===line.productId),variant=item.variants[line.variant];return {name:item.name,sku:variant.sku,finish:str(variant.dial),quantity:line.quantity,price:variant.price};});
  if(!items.length){error.textContent=tr('emptyOrder');return;}
  orderReference||='DM-'+crypto.randomUUID().slice(0,8).toUpperCase();
  if(data.backend){
   submit.disabled=true;error.textContent='';orderRequestKey||=crypto.randomUUID();
   try{const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({details:orderDraft,items:readCart(),requestKey:orderRequestKey})});const result=await response.json();if(!response.ok)throw new Error(result.error||tr('failed'));orderReference=result.id;items=result.items.map(item=>({...item,finish:str(item.finish)}));}
   catch(problem){error.textContent=problem.message;return;}finally{submit.disabled=false;}
  }
  const message=formatOrderRequest(orderDraft,items,{reference:orderReference,arabic:ar,currency:data.store.currency});
  const number=String(data.store.whatsapp).replace(/\D/g,'');if(!/^[1-9]\d{7,14}$/.test(number)){error.textContent=tr('failed');return;}
  form.hidden=true;get('drawer-title').textContent=tr('reviewTitle');
  const review=html('div','order-review');review.id='order-review';review.append(html('p','',tr('requestNotSent')));
  if(data.backend)review.prepend(html('p','small',ar?'حُفظ طلبك لدى المتجر. لم يُؤكَّد إرسال واتساب أو الدفع بعد.':'Your request is saved with the store. WhatsApp sending and payment are not yet confirmed.'));
  const draft=html('textarea','order-message');draft.id='order-message';draft.value=message;draft.readOnly=true;draft.rows=12;draft.setAttribute('aria-label',tr('reviewTitle'));review.append(draft);
  const copy=html('button','button ghost wide',tr('copy'));copy.type='button';const status=html('p','small');status.setAttribute('role','status');
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(message);status.textContent=tr('copied')}catch{draft.focus();draft.select();status.textContent=tr('manual')}});review.append(copy,status);
  const encoded=encodeURIComponent(message),long=encoded.length>7500;
  if(long)review.append(html('p','small',tr('longOrder')));
  const send=html('a','button dark wide',tr('openOrderWhatsApp'));send.id='order-whatsapp';send.href='https://wa.me/'+number+(long?'':'?text='+encoded);send.target='_blank';send.rel='noopener noreferrer';review.append(send);
  const alternate=String(data.store.whatsappAlternates?.[0]?.number||'').replace(/\D/g,'');
  if(/^[1-9]\d{7,14}$/.test(alternate)){const link=html('a','button ghost wide',tr('alternateOrderWhatsApp'));link.id='order-whatsapp-alternate';link.href='https://wa.me/'+alternate+(long?'':'?text='+encoded);link.target='_blank';link.rel='noopener noreferrer';review.append(link);}
  const edit=html('button','button ghost wide',tr('editDetails'));edit.type='button';edit.addEventListener('click',()=>{review.remove();form.hidden=false;get('drawer-title').textContent=tr('checkout');form.elements.namedItem('fullName').focus()});review.append(edit);container.append(review);send.focus();
 });
}
