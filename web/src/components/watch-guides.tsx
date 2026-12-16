'use client';
import Link from 'next/link';
import {useShop} from './shop';
import {guideHref,type GuideSummary} from '@/lib/guide-links';

export function GuideCards({guides}:{guides:GuideSummary[]}){
 const{arabic}=useShop(),lang=Number(arabic);
 return <div className="buying-guide-cards">{guides.map(guide=><article key={guide.slug}><h3><Link href={guideHref(guide.slug,arabic)}>{guide.title[lang]}</Link></h3><p>{guide.description[lang]}</p></article>)}</div>;
}
export function HomeWatchGuides({guides}:{guides:GuideSummary[]}){
 const{t,arabic}=useShop();
 return <section className="container section home-watch-guides" aria-labelledby="watch-shopping-kuwait">
  <header><p className="eyebrow">{t('THE WATCH JOURNAL','مجلة الساعات')}</p><h2 id="watch-shopping-kuwait">{t('Watches in Kuwait: find your finish','ساعات في الكويت: اختر اللون الذي يناسبك')}</h2>
  <p>{t('Diamond Milano is a watch shop at Shop No. 21 in Souk Al-Mubarakiya, Kuwait City. Compare men’s and women’s watches by model, dial colour and bracelet finish, see the price of your selection in KWD, and order with free delivery across Kuwait.','دايموند ميلانو متجر ساعات في محل رقم ٢١ بسوق المباركية بمدينة الكويت. قارن الساعات الرجالية والنسائية بحسب الطراز ولون الميناء والسوار، واطّلع على سعر اختيارك بالدينار، واطلب مع التوصيل المجاني إلى جميع مناطق الكويت.')}</p></header>
  <GuideCards guides={guides}/>
  <div className="watch-shopping-answers">
   <section><h3 id="where-to-buy-watches-kuwait">{t('Where can I buy a watch in Kuwait City?','أين يمكنني شراء ساعة في مدينة الكويت؟')}</h3><p>{t('Browse the Diamond Milano collection online or visit Shop No. 21 in Souk Al-Mubarakiya. Each selected finish has its own product link, photographs and price. Ask the team about the watch you want before visiting.','تصفّح مجموعة دايموند ميلانو عبر الموقع أو زر محل رقم ٢١ بسوق المباركية. لكل لون مختار رابط منتج وصور وسعر. اسأل الفريق عن الساعة التي تريدها قبل الزيارة.')} <Link href="/contact">{t('Shop address and contact details','عنوان المحل وبيانات التواصل')}</Link></p></section>
   <section><h3 id="how-to-order-watch-kuwait">{t('How do I order the exact watch colour?','كيف أطلب لون الساعة المحدّد؟')}</h3><p>{t('Choose the finish on its product page, check its KWD price and add it to your bag. Enter your delivery details at checkout, then send the prepared WhatsApp message. The team confirms the watch, total, payment arrangements and delivery time.','اختر اللون في صفحة المنتج وراجع سعره بالدينار وأضفه إلى الحقيبة. أدخل بيانات التوصيل عند إتمام الطلب، ثم أرسل رسالة واتساب الجاهزة. يؤكّد الفريق الساعة والمبلغ وترتيبات الدفع وموعد التوصيل.')} <Link href="/delivery">{t('How ordering and free Kuwait delivery work','طريقة الطلب والتوصيل المجاني داخل الكويت')}</Link></p></section>
   <section><h3 id="justdate-watch-kuwait">{t('Where are the JustDate watches?','أين أجد ساعات جست ديت؟')}</h3><p>{t('The JustDate family appears as Datejust and Lady-Datejust in this catalogue, with Diamond Milano as the listed brand. Compare the editions and exact colours in our buying guide.','تظهر مجموعة جست ديت باسم ديت جست وليدي ديت جست في الكتالوج، مع دايموند ميلانو بوصفها العلامة المدرجة. قارن النسخ والألوان المحدّدة في دليل الشراء.')} <Link href={guideHref('justdate-watches-kuwait',arabic)}>{t('JustDate watches in Kuwait','ساعات جست ديت في الكويت')}</Link></p></section>
  </div>
 </section>;
}
