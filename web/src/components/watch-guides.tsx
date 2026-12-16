'use client';
import Link from 'next/link';
import {ShoppingHelp} from './shopping-help';
import {useShop} from './shop';
import {guideHref,type GuideSummary} from '@/lib/guide-links';
import {shoppingAnswers} from '@/lib/shopping-answers';
import {guidePublicationDate} from '@/data/editorial-metadata';

export function GuideCards({guides}:{guides:GuideSummary[]}){
 const{arabic}=useShop(),lang=Number(arabic);
 return <div className="buying-guide-cards">{guides.map(guide=><div className="buying-guide-card" key={guide.slug}><h3 id={'guide-'+guide.slug}><Link href={guideHref(guide.slug,arabic)}>{guide.title[lang]}</Link></h3><p>{guide.description[lang]}</p><div className="guide-card-meta"><span className="guide-card-author">{arabic?'إعداد ':'By '}<Link href="/our-story" rel="author">{arabic?'دايموند ميلانو':'Diamond Milano'}</Link></span>{' · '}<time dateTime={guidePublicationDate}>{new Intl.DateTimeFormat(arabic?'ar-KW':'en-GB',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(guidePublicationDate+'T12:00:00Z'))}</time></div></div>)}</div>;
}
export function HomeWatchGuides({guides}:{guides:GuideSummary[]}){
 const{t,arabic,catalog}=useShop();
 const lang=Number(arabic),answers=shoppingAnswers(catalog.products);
 return <section className="container section home-watch-guides" aria-labelledby="watch-shopping-kuwait">
  <header><p className="eyebrow">{t('THE WATCH JOURNAL','مجلة الساعات')}</p><h2 id="watch-shopping-kuwait">{t('Watches in Kuwait: find your finish','ساعات في الكويت: اختر اللون الذي يناسبك')}</h2>
  <p>{t('Diamond Milano is a watch shop at Shop No. 21 in Souk Al-Mubarakiya, Kuwait City. Compare men’s and women’s watches by model, dial colour and bracelet finish, see the price of your selection in KWD, and order with free delivery across Kuwait.','دايموند ميلانو متجر ساعات في محل رقم ٢١ بسوق المباركية بمدينة الكويت. قارن الساعات الرجالية والنسائية بحسب الطراز ولون الميناء والسوار، واطّلع على سعر اختيارك بالدينار، واطلب مع التوصيل المجاني إلى جميع مناطق الكويت.')}</p></header>
  <GuideCards guides={guides}/>
  <div className="watch-shopping-answers" id="shopping-questions">{answers.map(item=><section key={item.id}><h3 id={item.id}>{item.question[lang]}</h3><p id={item.id+'-answer'}>{item.answer[lang]} <Link href={item.link.href[lang]}>{item.link.label[lang]}</Link></p></section>)}</div>
  <ShoppingHelp/>
 </section>;
}
