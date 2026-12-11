'use strict';
const editorialWords = {
 collectionEyebrow:['A matter of character','مسألة ذوق'],
 collectionHeading:['Find your own rhythm.','إيقاع يعبّر عنك.'],
 collectionIntro:['Five distinctive designs. One that feels entirely yours.','خمسة تصاميم مميّزة. أحدها يعبّر عنك تماماً.'],
 magazine:['Our magazine','مجلّتنا'],
 journalEyebrow:['The Diamond Milano journal','مجلّة دايموند ميلانو'],
 magazineIntro:['Stories of style. Details that make a difference.','حكايات الأناقة. تفاصيل تصنع الفرق.'],
 allStories:['Explore the stories','اكتشف الحكايات'],
 readStory:['Read the story','اقرأ الحكاية'],
 backMagazine:['Back to the magazine','العودة إلى المجلّة'],
 campaignLabel:['The Diamond Milano edit','مختارات دايموند ميلانو'],
 cityKicker:['A signature for every day','إطلالة لكل يوم'],
 cityHeading:['Make the moment yours.','اجعل اللحظة لك.'],
 quietKicker:['An expression of you','تعبير عنك'],
 quietHeading:['Elegance, in your own time.','أناقة على إيقاعك.'],
 discoverJustdate:['Discover JustDate','اكتشف JustDate'],
 discoverTank:['Discover Tank Française','اكتشف Tank Française'],
 collectionFacts:['The collection at a glance','المجموعة في لمحة'],
 fiveModels:['Distinctive designs','تصاميم مميّزة'],
 fiveModelsCopy:['From a classic circle to an unexpected curve.','من الدائرة الكلاسيكية إلى المنحنيات الجريئة.'],
 fourBezels:['GMT bezel colours','ألوان إطار GMT'],
 fourBezelsCopy:['Four photographed finishes. A different perspective.','أربعة ألوان مصوّرة. منظور مختلف.'],
 twoLanguages:['Languages, one collection','لغتان، مجموعة واحدة'],
 twoLanguagesCopy:['Discover every detail in English or Arabic.','اكتشف كل التفاصيل بالعربية أو الإنجليزية.'],
 personalCare:['Personal guidance','مساعدة شخصية'],
 personalCareCopy:['A conversation to help you find your watch.','حوار يساعدك على اختيار ساعتك.'],
 footerEyebrow:['At your service','في خدمتك'],
 footerHeading:['Your next chapter starts here.','فصلك القادم يبدأ هنا.'],
 footerIntro:['A question, a favourite, a little advice. Let’s talk watches.','سؤال، ساعة أعجبتك، أو نصيحة صغيرة. لنتحدّث عن الساعات.'],
 speakToUs:['Speak with us','تحدّث معنا'],
 footerTagline:['For the moments that become your story.','للحظات التي تصبح حكايتك.'],
 footerBrand:['The world of Diamond Milano','عالم دايموند ميلانو'],
 footerLegal:['Information','معلومات'],
 footerCountry:['Kuwait · English / العربية','الكويت · العربية / English'],
 footerCopyright:['© Diamond Milano. All rights reserved.','© دايموند ميلانو. جميع الحقوق محفوظة.'],
 footerPreview:['Store preview · Prices and availability on enquiry','معاينة المتجر · الأسعار والتوافر عند الاستفسار'],
 imageNote:['Campaign photography created with AI. Explore the product pages for watch photographs and finishes.','صور الحملة أُنشئت بالذكاء الاصطناعي. تصفّح صفحات المنتجات لصور الساعات وألوانها.'],
 cityAlt:['A model in a navy jacket wearing a blue-dial silver watch beside sunlit stone architecture.','عارض يرتدي سترة كحلية وساعة فضيّة بميناء أزرق بجوار عمارة حجرية مضاءة بالشمس.'],
 quietAlt:['A model in an ivory blouse wearing a rectangular silver watch by a sunlit window.','عارضة ترتدي بلوزة عاجية وساعة فضيّة مستطيلة بجوار نافذة مضاءة بالشمس.'],
 detailAlt:['A blue-dial silver watch worn with a pale blue shirt at a sunlit café table.','ساعة فضيّة بميناء أزرق مع قميص أزرق فاتح على طاولة مقهى مضاءة بالشمس.']
};
const editorialStories = [
 {slug:'the-everyday-signature',image:'everyday-detail',alt:'detailAlt',category:['Style notes','ملاحظات الأناقة'],title:['The everyday signature','إطلالتك اليومية'],intro:['Some details become part of who you are.','بعض التفاصيل تصبح جزءاً منك.'],product:'juste',paragraphs:[
  ['A crisp cuff. A familiar colour. A watch you reach for without a second thought. Personal style often begins with the small things you choose to wear again and again.','كمّ أنيق. لون مألوف. ساعة تختارها دون تردّد. يبدأ الأسلوب الشخصي غالباً بالأشياء الصغيرة التي تحبّ ارتداءها كل يوم.'],
  ['JustDate brings a midnight-blue dial together with a light-catching ridged bezel and silver-tone links. The blue adds depth to a white shirt, softens a tailored jacket and sits easily alongside everyday denim.','تجمع JustDate بين ميناء أزرق ليلي وإطار محزّز يلتقط الضوء ووصلات فضيّة اللون. يضيف الأزرق عمقاً إلى القميص الأبيض، ويلائم السترة الأنيقة والجينز اليومي.'],
  ['Start with the photographed Midnight Blue finish. Explore the other dial previews, then ask us about the finish and availability that suit you. The best choice is the one that feels like your own.','ابدأ بلون الأزرق الليلي المصوّر. استكشف معاينات الألوان الأخرى، ثم اسألنا عن اللون والتوافر المناسبين لك. الاختيار الأجمل هو الذي يشبهك.']
 ]},
 {slug:'a-study-in-shape',image:'quiet-moments',alt:'quietAlt',category:['Design perspective','منظور التصميم'],title:['A study in shape','حكاية الشكل'],intro:['A different outline changes everything.','خطوط مختلفة تغيّر كل شيء.'],product:'rettangolo',paragraphs:[
  ['Before you notice a dial, you notice its outline. A circle feels familiar. A rectangle feels composed. An unexpected curve invites a second look. The shape of a watch is its first expression.','قبل أن تلاحظ الميناء، تلاحظ حدوده. الدائرة مألوفة، والمستطيل متوازن، والمنحنى غير المتوقع يدعوك للنظر من جديد. شكل الساعة هو تعبيرها الأول.'],
  ['Tank Française pairs a rectangular silver-tone case with an ivory-tone dial and dark Roman numerals. Its clean geometry makes a quiet statement beside a flowing sleeve or a simple tailored silhouette.','تجمع Tank Française بين علبة مستطيلة فضيّة اللون وميناء عاجي وأرقام رومانية داكنة. تضيف هندستها الواضحة حضوراً هادئاً مع الأكمام المنسدلة أو الملابس البسيطة الأنيقة.'],
  ['For a more sculptural direction, explore the asymmetric Crash. For something softer, discover the floral Sweet Alhambra. There is no single way to express yourself. Begin with the shape that draws you in.','لإطلالة أكثر جرأة، استكشف Crash غير المتماثلة. ولطابع أكثر نعومة، اكتشف Sweet Alhambra الزهرية. لا توجد طريقة واحدة للتعبير عن نفسك. ابدأ بالشكل الذي يلفت نظرك.']
 ]},
 {slug:'moments-worth-keeping',image:'city-hours',alt:'cityAlt',category:['The art of gifting','فنّ الإهداء'],title:['Moments worth keeping','لحظات تبقى'],intro:['A thoughtful choice, a lasting association.','اختيار مدروس، وذكرى ترافقه.'],product:'juste',paragraphs:[
  ['A celebration, a new beginning or simply a thank you. A watch can become a reminder of the moment it was given, and of the person who chose it.','مناسبة سعيدة، بداية جديدة، أو مجرّد شكر. قد تصبح الساعة تذكيراً باللحظة التي أُهديت فيها، وبالشخص الذي اختارها.'],
  ['Let their everyday style guide you. Notice the colours they wear, whether they prefer silver or gold tones, and whether their accessories are understated or expressive. A familiar detail can make the choice feel personal.','دع أسلوبهم اليومي يرشدك. لاحظ ألوانهم المفضّلة، وميلهم إلى الفضي أو الذهبي، وإلى الإكسسوارات الهادئة أو اللافتة. تفصيل مألوف يجعل الاختيار شخصياً.'],
  ['Explore the designs in our collection and save your favourites to the cart. If you would like a second opinion, speak with us before choosing. We can help you compare the photographed finishes and confirm availability.','استكشف تصاميم مجموعتنا واحفظ المفضّل لديك في السلة. إذا أردت رأياً آخر، تحدّث معنا قبل الاختيار. نساعدك في مقارنة الألوان المصوّرة والتأكّد من التوافر.']
 ]}
];
function renderEditorialPage(route,{arabic,assets,href}) {
 const text=pair=>pair[Number(arabic)];
 const node=(tag,cls,value)=>{const element=document.createElement(tag);if(cls)element.className=cls;if(value)element.textContent=text(value);return element};
 const imageFor=story=>{const image=node('img');image.src=assets.editorial[story.image]||assets.catalogue.images[story.referenceImage];image.alt=text(story.altText||editorialWords[story.alt]);image.width=1536;image.height=1024;return image};
 const card=story=>{
  const a=node('a','magazine-card');a.href=href('magazine/'+story.slug);
  const image=imageFor(story);image.loading='lazy';
  const copy=node('div','magazine-card-copy');copy.append(node('p','editorial-kicker',story.category),node('h2','',story.title),node('span','editorial-text-link',editorialWords.readStory));
  a.append(image,copy);return a;
 };
 const fragment=document.createDocumentFragment();
 const header=node('header','info-header');const title=node('h1','');title.id='info-title';
 if(route==='magazine'){
  title.textContent=text(editorialWords.magazine);
  header.append(node('p','info-eyebrow',editorialWords.journalEyebrow),title,node('p','info-intro',editorialWords.magazineIntro));
  const grid=node('div','magazine-grid magazine-index');grid.append(...editorialStories.map(card));
  fragment.append(header,grid);
 }else{
  const story=editorialStories.find(story=>'magazine/'+story.slug===route);
  const back=node('a','editorial-back',editorialWords.backMagazine);back.href=href('magazine');
  title.textContent=text(story.title);header.append(back,node('p','info-eyebrow',story.category),title,node('p','info-intro',story.intro));
  const image=imageFor(story);image.className='story-image';
  const body=node('div','story-body');body.append(...story.paragraphs.map(copy=>node('p','',copy)));
  const product=node('a','editorial-button story-product-link',story.productName?['Discover '+story.productName,'اكتشف '+story.productName]:story.product==='rettangolo'?editorialWords.discoverTank:editorialWords.discoverJustdate);product.href=href('watch',story.product);body.append(product);
  fragment.append(header,image,body);
 }
 fragment.append(node('p','campaign-disclosure',editorialWords.imageNote));return fragment;
}
