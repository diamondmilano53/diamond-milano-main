const informationPages = {
 terms:{title:['Conditions of sale','شروط البيع'],intro:['A clear conversation before you pay.','تواصل واضح قبل الدفع.']},
 straps:{title:['Bracelets & straps','الأساور والأحزمة'],intro:['The finishing touch to your watch.','اللمسة الأخيرة لساعتك.']},
 magazine:{title:editorialWords.magazine},
 ...Object.fromEntries(editorialStories.map(story=>['magazine/'+story.slug,{title:story.title}])),
 about:{title:['About Diamond Milano','عن دايموند ميلانو'],intro:['Distinctive shapes. A personal choice.','تصاميم مميّزة. اختيار يعبّر عنك.']},
 contact:{title:['Contact','تواصل معنا'],intro:['A little guidance makes choosing easier.','القليل من المساعدة يجعل الاختيار أسهل.']},
 faq:{title:['Frequently asked questions','الأسئلة الشائعة'],intro:['The details to know before you choose.','تفاصيل تساعدك قبل الاختيار.']},
 delivery:{title:['Delivery & payment','التوصيل والدفع'],intro:['Order and arrange payment through WhatsApp.','اطلب ورتّب الدفع عبر واتساب.']},
 returns:{title:['Returns & exchanges','الإرجاع والاستبدال'],intro:['Clear terms belong with every purchase.','شروط واضحة مع كل عملية شراء.']},
 'watch-care':{title:['Caring for your watch','العناية بساعتك'],intro:['Small habits that keep your watch looking its best.','عادات بسيطة تحافظ على مظهر ساعتك.']},
 privacy:{title:['Privacy in this preview','الخصوصية في هذه المعاينة'],intro:['What this website currently keeps in your browser.','ما يحفظه هذا الموقع حالياً في متصفحك.']}
};
function renderInformationPage(route,{arabic,assets,href,portrait}) {
 if(route==='magazine'||route.startsWith('magazine/'))return renderEditorialPage(route,{arabic,assets,href});
 const text=pair=>pair[Number(arabic)];
 const node=(tag,cls,value)=>{
  const element=document.createElement(tag);
  if(cls)element.className=cls;
  if(value!==undefined)element.textContent=Array.isArray(value)?text(value):value;
  return element;
 };
 const link=(label,type,id,cls='info-link')=>{
  const a=node('a',cls,label);a.href=href(type,id);return a;
 };
 const section=(title,body)=>{
  const s=node('section','info-section');
  s.append(node('h2','',title),node('p','',body));return s;
 };
 const fragment=document.createDocumentFragment(),page=informationPages[route];
 const head=node('header','info-header');
 const title=node('h1','',page.title);title.id='info-title';
 head.append(node('p','info-eyebrow',['Diamond Milano · Kuwait','دايموند ميلانو · الكويت']),title,node('p','info-intro',page.intro));
 fragment.append(head);
 const body=node('div','info-body');
 if(route==='terms'||route==='straps'){
  const entries=route==='terms'?[
   [['Ordering through WhatsApp','الطلب عبر واتساب'],['Choose a watch and photographed finish, add your quantity and enter the delivery details. Review your request before opening WhatsApp. Press Send in WhatsApp to share it with the store.','اختر الساعة واللون المصوّر والكمية وأدخل بيانات التوصيل. راجع الطلب قبل فتح واتساب. اضغط إرسال في واتساب لمشاركته مع المتجر.']],
   [['Price, availability and payment','السعر والتوافر والدفع'],['The store confirms stock, the final KWD price, delivery charges and payment instructions in your WhatsApp conversation. Preparing a request does not reserve stock or mean that payment has been made.','يؤكّد المتجر المخزون والسعر النهائي بالدينار ورسوم التوصيل وتعليمات الدفع في محادثة واتساب. لا يعني إعداد الطلب حجز المخزون أو إتمام الدفع.']],
   [['Confirm the details before payment','أكّد التفاصيل قبل الدفع'],['Confirm the selected reference, finish, sizing, materials, delivery timing, return conditions and any warranty coverage directly with the store before agreeing to payment.','أكّد المرجع واللون والمقاس والخامات وموعد التوصيل وشروط الإرجاع وأي تغطية ضمان مباشرة مع المتجر قبل الموافقة على الدفع.']]
  ]:[
   [['Find your finish','اختر السوار المناسب'],['Explore linked metal-tone bracelets, wrap-around designs and coloured straps in the watch collection. Each product page shows the photographed finishes available for enquiry.','استكشف الأساور ذات الوصلات المعدنية والتصاميم الملتفة والأحزمة الملوّنة في المجموعة. تعرض صفحة كل منتج الألوان المصوّرة المتاحة للاستفسار.']],
   [['Sizing and replacements','المقاسات والاستبدال'],['Ask the store about fit, sizing adjustments and replacement strap availability for your selected model. Straps are not listed as separate products unless the store confirms an option.','اسأل المتجر عن المقاس وإمكانية التعديل وتوافر حزام بديل للطراز المختار. لا تُعرض الأحزمة كمنتجات منفصلة إلا عند تأكيد الخيار من المتجر.']]
  ];
  for(const [title,copy] of entries)body.append(section(title,copy));
  body.append(link(['Explore the collection','استكشف المجموعة'],'collection',undefined,'button dark'));
 }else if(route==='about'){
  body.append(node('p','about-lead',[
   'Diamond Milano brings together expressive watch designs for customers in Kuwait. This collection preview lets you explore each shape, look closely at the supplied product photography, and find a style that feels like yours.',
   'تجمع دايموند ميلانو تصاميم ساعات معبّرة لعملائها في الكويت. تتيح لك هذه المعاينة استكشاف أشكال المجموعة، والتأمل في صور المنتجات المقدّمة، واختيار أسلوب يشبهك.'
  ]));
  const photographs=node('div','about-photographs');
  for(const [id,name] of [['juste','JustDate'],['forma','Crash'],['fleur','Sweet Alhambra']]){
   const a=link(name,'watch',id,'about-watch'),image=node('img');a.setAttribute('aria-label',name);
   image.alt=name;image.width=400;image.height=620;image.loading='lazy';image.src=assets[id];
   portrait(id,0).then(src=>{if(image.isConnected)image.src=src}).catch(()=>{});
   a.replaceChildren(image,node('span','',name));photographs.append(a);
  }
  body.append(photographs,section(['Choose the details that speak to you','اختر التفاصيل التي تعبّر عنك'],[
   'From the round JustDate and GMT-Master II to Crash, Tank Française and Sweet Alhambra, each model has its own silhouette. The GMT offers photographed bezel finishes; JustDate also includes clearly labelled illustrative dial previews.',
   'من JustDate وGMT-Master II الدائريتين إلى Crash وTank Française وSweet Alhambra، لكل طراز شكله الخاص. تتوفر صور لألوان إطار GMT، وتضم JustDate أيضاً معاينات توضيحية لألوان الميناء مع تمييزها بوضوح.'
  ]),link(['Explore the collection','استكشف المجموعة'],'collection',undefined,'button dark'));
 }else if(route==='contact'){
  const config=assets.store||{},channels=node('div','contact-channels');
  if(config.whatsapp){
   const number=String(config.whatsapp).replace(/\D/g,'');
   if(/^[1-9]\d{7,14}$/.test(number)){
    const s=node('section','contact-channel');s.append(node('h2','',['WhatsApp enquiries','استفسارات واتساب']));
    const a=node('a','info-link',config.whatsappDisplay||'+'+number);a.href='https://wa.me/'+number;a.target='_blank';a.rel='noopener noreferrer';a.dir='ltr';s.append(a);channels.append(s);
   }
  }
  for(const alternate of config.whatsappAlternates||[]){const number=String(alternate.number).replace(/\D/g,'');if(/^[1-9]\d{7,14}$/.test(number)){const s=node('section','contact-channel');s.append(node('h2','',['WhatsApp · second contact','واتساب · جهة اتصال ثانية']));const a=node('a','info-link',alternate.display);a.href='https://wa.me/'+number;a.target='_blank';a.rel='noopener noreferrer';a.dir='ltr';s.append(a);channels.append(s);}}
  if(config.phone){const s=node('section','contact-channel');s.append(node('h2','',['Call the store','اتصل بالمتجر']));const a=node('a','info-link',config.phoneDisplay);a.href='tel:+'+String(config.phone).replace(/\D/g,'');a.dir='ltr';s.append(a);channels.append(s);}
  if(config.supportEmail&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.supportEmail)){
   const s=node('section','contact-channel');s.append(node('h2','',['Email the store','البريد الإلكتروني للمتجر']));
   const a=node('a','info-link',config.supportEmail);a.href='mailto:'+config.supportEmail;a.dir='ltr';s.append(a);channels.append(s);
  }
  if(config.publicAddress){
   const s=node('section','contact-channel');s.append(node('h2','',['Visit us','زرنا']),node('p','',config.publicAddress));channels.append(s);
  }
  if(channels.children.length)body.append(channels);
  else body.append(node('p','info-note',[
   'Official store contact details are awaiting confirmation for this preview.',
   'تفاصيل التواصل الرسمية للمتجر بانتظار التأكيد لهذه المعاينة.'
  ]));
  body.append(section(['Enquire about a particular watch','استفسر عن ساعة معيّنة'],[
   'Open a watch page, choose its dial or bezel finish, and select WhatsApp enquiry below the product details. Your message will include the model and finish you selected.',
   'افتح صفحة الساعة، واختر لون الميناء أو الإطار، ثم اختر استفسار واتساب أسفل تفاصيل المنتج. ستتضمن رسالتك الطراز واللون المختارين.'
  ]),link(['Find your watch','اختر ساعتك'],'collection',undefined,'button dark'));
 }else if(route==='faq'){
  const questions=[
  [
    [
      "Where is delivery available?",
      "أين يتوفر التوصيل؟"
    ],
    [
      "The store serves customers in Kuwait. Confirm your delivery area, charges and timing with the store in WhatsApp before payment.",
      "يخدم المتجر العملاء في الكويت. أكّد منطقة التوصيل والرسوم والموعد مع المتجر عبر واتساب قبل الدفع."
    ]
  ],
  [
    [
      "How do I place an order?",
      "كيف أطلب ساعة؟"
    ],
    [
      "Choose the watch, photographed finish and quantity. Enter your contact and delivery details, review the request, then open WhatsApp and press Send. The store will confirm stock and arrange payment there.",
      "اختر الساعة واللون المصوّر والكمية. أدخل بيانات التواصل والتوصيل وراجع الطلب، ثم افتح واتساب واضغط إرسال. سيؤكّد المتجر المخزون ويرتّب الدفع هناك."
    ]
  ],
  [
    [
      "Can I choose a different colour?",
      "هل يمكنني اختيار لون آخر؟"
    ],
    [
      "Yes. Each product page groups its photographed finishes and gallery views. Choose the finish you want; its reference code and quantity are included in your order request. The opening hero also keeps its clearly labelled illustrative dial previews.",
      "نعم. تجمع صفحة كل منتج ألوانه المصوّرة وصور المعرض. اختر اللون المطلوب؛ يُضاف مرجعه وكميته إلى طلبك. ويحتفظ العرض الافتتاحي أيضاً بمعاينات الألوان التوضيحية مع تمييزها بوضوح."
    ]
  ],
  [
    [
      "When are the price and stock confirmed?",
      "متى يتأكد السعر والمخزون؟"
    ],
    [
      "The store confirms the final KWD price, stock and delivery fee in WhatsApp before payment. Adding a watch to the cart does not reserve it.",
      "يؤكّد المتجر السعر النهائي بالدينار والمخزون ورسوم التوصيل عبر واتساب قبل الدفع. إضافة الساعة إلى السلة لا تحجزها."
    ]
  ],
  [
    [
      "Are my delivery details saved on the website?",
      "هل تُحفظ بيانات التوصيل في الموقع؟"
    ],
    [
      "Saving and reviewing checkout stores your contact details and delivery address with your order request for the store to manage. These details are not saved in browser storage. Cart items and your language preference can be saved on this browser.",
      "تُحفظ بيانات التواصل وعنوان التوصيل مع طلب الشراء عند حفظه ومراجعته ليتمكّن المتجر من إدارته. لا تُحفظ هذه البيانات في تخزين المتصفح. يمكن حفظ عناصر السلة واللغة في هذا المتصفح."
    ]
  ],
  [
    [
      "What are the return and warranty terms?",
      "ما شروط الإرجاع والضمان؟"
    ],
    [
      "Ask the store for the applicable written return, exchange and warranty terms for your selected model before payment.",
      "اطلب من المتجر شروط الإرجاع والاستبدال والضمان المكتوبة الخاصة بالطراز المختار قبل الدفع."
    ]
  ]
];
  const list=node('div','faq-list');
  for(const [question,answer] of questions){
   const item=node('details','faq-item');item.append(node('summary','',question),node('p','',answer));list.append(item);
  }
  body.append(list,link(['Delivery & payment details','تفاصيل التوصيل والدفع'],'delivery'));
 }else if(route==='delivery'){
  body.append(node('p','about-lead',['Choose your watch online. Confirm the final details and arrange payment directly with the store on WhatsApp.','اختر ساعتك عبر الموقع. أكّد التفاصيل النهائية ورتّب الدفع مباشرة مع المتجر عبر واتساب.']));
  for(const [title,copy] of [
   [['01 · Choose and review','٠١ · اختر وراجع'],['Select your photographed finish and quantity. Enter your full contact and delivery details and review the order request.','اختر اللون المصوّر والكمية. أدخل بيانات التواصل والتوصيل كاملة وراجع طلب الشراء.']],
   [['02 · Send through WhatsApp','٠٢ · أرسل عبر واتساب'],['Open the prepared message and press Send in WhatsApp. For a long request, copy the full message and paste it into the conversation.','افتح الرسالة المعدّة واضغط إرسال في واتساب. للطلب الطويل، انسخ الرسالة كاملة والصقها في المحادثة.']],
   [['03 · Confirm before payment','٠٣ · أكّد قبل الدفع'],['The store confirms availability, the final KWD price, delivery charges, timing and payment instructions. No payment is collected by this website.','يؤكّد المتجر التوافر والسعر النهائي بالدينار ورسوم التوصيل والموعد وتعليمات الدفع. لا يجمع هذا الموقع أي دفعة.']]
  ])body.append(section(title,copy));
  body.append(link(['Speak with the store','تحدّث مع المتجر'],'contact',undefined,'button dark'));
 }else if(route==='returns'){
  body.append(node('p','info-note',[
   'Return, exchange and warranty policies are awaiting the store’s approval. No return window or warranty promise is set by this preview.',
   'سياسات الإرجاع والاستبدال والضمان بانتظار اعتماد المتجر. لا تحدد هذه المعاينة مدة إرجاع أو وعداً بالضمان.'
  ]),section(['Confirm the terms before ordering','تأكّد من الشروط قبل الطلب'],[
   'Ask the store for the applicable return period, any conditions for exchanges, and the process for reporting an issue. Keep the written terms and your order confirmation.',
   'اسأل المتجر عن مدة الإرجاع المطبّقة وشروط الاستبدال وإجراءات الإبلاغ عن أي مشكلة. احتفظ بالشروط المكتوبة وتأكيد طلبك.'
  ]),section(['If you need help with an item','إذا احتجت مساعدة بخصوص منتج'],[
   'Prepare the model name, the selected finish, your order reference if available, and clear photographs showing the issue. Contact the store to agree the next step.',
   'جهّز اسم الطراز واللون المختار ورقم الطلب إن توفر وصوراً واضحة توضّح المشكلة. تواصل مع المتجر للاتفاق على الخطوة التالية.'
  ]),link(['Contact the store','تواصل مع المتجر'],'contact',undefined,'button dark'));
 }else if(route==='watch-care'){
  for(const [title,copy] of [
   [['Clean gently','نظّف بلطف'],['Use a soft, dry cloth to remove dust and fingerprints. Keep perfume, cleaning agents and abrasive materials away from the case, dial and strap.','استخدم قطعة قماش ناعمة وجافة لإزالة الغبار وآثار الأصابع. أبعد العطور ومواد التنظيف والمواد الكاشطة عن العلبة والميناء والحزام.']],
   [['Check water resistance','تحقّق من مقاومة الماء'],['Water resistance has not been verified for these models in this preview. Keep the watch dry until the store supplies the specification for your exact model.','لم تُتحقق مقاومة الماء لهذه الطرازات في المعاينة. حافظ على الساعة جافة إلى أن يقدّم المتجر مواصفات طرازك بالتحديد.']],
   [['Care for the strap','اعتنِ بالحزام'],['Keep leather-style straps away from prolonged moisture and direct heat. Wipe metal bracelets with a soft cloth and let a qualified watch professional handle sizing or repairs.','أبعد الأحزمة ذات الطابع الجلدي عن الرطوبة لفترات طويلة والحرارة المباشرة. امسح الأساور المعدنية بقماش ناعم، واترك تعديل المقاس أو الإصلاح لمختص ساعات.']],
   [['Store with a little space','احفظها بمساحة كافية'],['Place your watch in a clean, dry location, separated from other jewellery that could scratch its surfaces. Avoid strong impacts and prolonged heat.','احفظ ساعتك في مكان نظيف وجاف، بعيداً عن المجوهرات التي قد تخدش أسطحها. تجنّب الصدمات القوية والحرارة لفترات طويلة.']]
  ])body.append(section(title,copy));
 }else if(route==='privacy'){
  for(const [title,copy] of [
   [['Saved on this browser','ما يُحفظ في هذا المتصفح'],['This site saves cart items and your language choice in browser storage. The opening watch viewer may remember its selected finish for this tab. These preferences do not create a customer account.','يحفظ الموقع عناصر السلة واللغة في تخزين المتصفح. وقد يتذكر العرض الافتتاحي لون الساعة في علامة التبويب هذه. لا تنشئ هذه التفضيلات حساب عميل.']],
   [['Contact and delivery details','بيانات التواصل والتوصيل'],['The order form asks for your name, phone number, delivery address and optional email or delivery notes. Saving and reviewing checkout stores your request for the store to manage fulfilment. Access is restricted to the owner dashboard. Details are not written to browser storage. Contact the store to request deletion. Closing the form clears its unsaved draft.','يطلب نموذج الشراء الاسم والهاتف وعنوان التوصيل، مع بريد إلكتروني وملاحظات اختيارية. يُحفظ الطلب عند حفظه ومراجعته ليُديره المتجر عبر لوحة المالك المحمية. لا تُكتب البيانات في تخزين المتصفح. تواصل مع المتجر لطلب حذفها. يُمسح النموذج غير المحفوظ عند إغلاقه.']],
   [['Sharing through WhatsApp','المشاركة عبر واتساب'],['After you agree and review the request, you can open a prepared WhatsApp message containing your details and selected watches. You decide whether to send it. WhatsApp and the store then handle the conversation and payment arrangements.','بعد الموافقة ومراجعة الطلب، يمكنك فتح رسالة واتساب معدّة تتضمّن بياناتك والساعات المختارة. تقرر أنت إرسالها. يتولى واتساب والمتجر بعدها المحادثة وترتيبات الدفع.']],
   [['Managing your information','إدارة معلوماتك'],['Remove cart items or clear browser storage to reset your preferences. Contact the store through the Contact page about information you have sent in WhatsApp. Do not enter card numbers, passwords or identity documents in the delivery notes.','احذف عناصر السلة أو امسح تخزين المتصفح لإعادة ضبط التفضيلات. تواصل مع المتجر عبر صفحة التواصل بشأن المعلومات التي أرسلتها في واتساب. لا تُدخل أرقام بطاقات أو كلمات مرور أو وثائق هوية في ملاحظات التوصيل.']]
  ])body.append(section(title,copy));

 }
 fragment.append(body);return fragment;
}
