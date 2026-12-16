import {guideWordCount} from '@/lib/editorial-word-count';
import type {Metadata} from 'next';
import Link from 'next/link';
import {homePath} from '@/lib/homepage';
import {guideModifiedDate} from '@/data/editorial-metadata';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {buyingGuides,guidePublicationDate} from '@/data/buying-guides';
import {guideHref} from '@/lib/guide-links';
import {absoluteUrl} from '@/lib/search-metadata';
import {getCatalogue} from '@/lib/catalogue-server';
import {finishHref,firstFinish,priceLabel,productTitle,watchImage} from '@/lib/catalogue';
import {storeSchema} from '@/lib/business-schema';
import {StructuredData} from './structured-data';

export type GuidePageProps={params:Promise<{slug:string}>};
async function selection({params}:GuidePageProps){const{slug}=await params,guide=buyingGuides.find(g=>g.slug===slug);if(!guide)notFound();return guide;}
export async function buyingGuideMetadata(props:GuidePageProps,arabic=false):Promise<Metadata>{
 const guide=await selection(props),lang=Number(arabic),en=absoluteUrl(guideHref(guide.slug)),ar=absoluteUrl(guideHref(guide.slug,true)),url=arabic?ar:en;
 return{title:guide.title[lang],description:guide.description[lang],alternates:{canonical:url,languages:{'en-KW':en,'ar-KW':ar,'x-default':en}},openGraph:{type:'article',title:guide.title[lang],description:guide.description[lang],url,locale:arabic?'ar_KW':'en_KW',publishedTime:guidePublicationDate,modifiedTime:guideModifiedDate}};
}
export async function BuyingGuidePage(props:GuidePageProps,arabic=false){
 const[guide,catalog]=await Promise.all([selection(props),getCatalogue()]),lang=Number(arabic),t=(en:string,ar:string)=>arabic?ar:en;
 const watches=catalog.products.filter(p=>p.published!==false&&guide.models.includes(p.sku)&&p.variants.some(v=>v.active!==false)),hero=watches[0],image=hero?watchImage(catalog,hero):undefined,url=absoluteUrl(guideHref(guide.slug,arabic));
 const article={'@type':'BlogPosting','@id':url+'#article',url,mainEntityOfPage:url,headline:guide.title[lang],description:guide.description[lang],inLanguage:arabic?'ar-KW':'en-KW',datePublished:guidePublicationDate,dateModified:guideModifiedDate,wordCount:guideWordCount(guide,lang),author:{'@id':absoluteUrl('/contact#store')},publisher:{'@id':absoluteUrl('/contact#store')},...(image?{image:[absoluteUrl(image)]}:{})};
 const crumbs={'@type':'BreadcrumbList',itemListElement:[{name:t('Home','الرئيسية'),item:absoluteUrl(homePath(arabic))},{name:t('Watch journal','مجلة الساعات'),item:absoluteUrl('/magazine')},{name:guide.title[lang],item:url}].map((item,index)=>({'@type':'ListItem',position:index+1,...item}))};
 return <article className="container buying-guide-page" lang={arabic?'ar':'en'} dir={arabic?'rtl':'ltr'}>
  <StructuredData value={{'@context':'https://schema.org','@graph':[storeSchema(),article,crumbs]}}/>
  <nav className="breadcrumbs" aria-label={t('Breadcrumb','مسار التنقل')}><Link href={homePath(arabic)}>{t('Home','الرئيسية')}</Link><span>/</span><Link href="/magazine">{t('Watch journal','مجلة الساعات')}</Link></nav>
  <header className="page-heading"><p className="eyebrow">{t('DIAMOND MILANO · BUYING GUIDE','دايموند ميلانو · دليل الشراء')}</p><h1>{guide.title[lang]}</h1><p className="guide-byline">{t('By Diamond Milano','إعداد دايموند ميلانو')} · <time dateTime={guidePublicationDate}>{new Intl.DateTimeFormat(arabic?'ar-KW':'en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(guidePublicationDate+'T12:00:00Z'))}</time></p><p className="guide-lead">{guide.intro[lang]}</p></header>
  {hero&&image&&<figure className="guide-photo"><Image src={image} alt={productTitle(hero,hero.variants[firstFinish(hero)],arabic)+' · '+hero.variants[firstFinish(hero)].dial[lang]} width={1000} height={700} sizes="(max-width:700px) 94vw, 65vw" unoptimized/><figcaption><Link href={finishHref(hero,firstFinish(hero),arabic)}>{t('View this selected watch','اعرض هذه الساعة المختارة')}</Link></figcaption></figure>}
  <nav className="guide-contents" aria-label={t('In this guide','في هذا الدليل')}><h2 id="guide-contents">{t('In this guide','في هذا الدليل')}</h2><ul>{guide.sections.map(section=><li key={section.id}><a href={'#'+section.id}>{section.heading[lang]}</a></li>)}<li><a href="#compare-finishes">{t('Compare selected finishes and prices','قارن الألوان المختارة والأسعار')}</a></li><li><a href="#questions">{t('Questions before you order','أسئلة قبل الطلب')}</a></li></ul></nav>
  <div className="guide-body">{guide.sections.map(section=><section key={section.id} aria-labelledby={section.id}><h2 id={section.id}>{section.heading[lang]}</h2>{section.paragraphs.map((paragraph,index)=><p key={index}>{paragraph[lang]}</p>)}{section.steps&&<ol>{section.steps.map(step=><li key={step[0]}>{step[lang]}</li>)}</ol>}</section>)}</div>
  {watches.length>0&&<section aria-labelledby="compare-finishes" className="guide-selection"><h2 id="compare-finishes">{t('Compare selected finishes and prices','قارن الألوان المختارة والأسعار')}</h2><p>{t('These links open the exact finish shown. Prices come from the current catalogue; review your selected watch and bag total before ordering.','تفتح هذه الروابط اللون المحدّد المعروض. تُؤخذ الأسعار من الكتالوج الحالي؛ راجع ساعتك المختارة ومبلغ الحقيبة قبل الطلب.')}</p><div className="guide-table-scroll"><table><caption>{t('Selected watches available to browse','ساعات مختارة متاحة للتصفّح')}</caption><thead><tr><th scope="col">{t('Watch','الساعة')}</th><th scope="col">{t('Finish','اللون')}</th><th scope="col">{t('Price','السعر')}</th></tr></thead><tbody>{watches.flatMap(watch=>watch.variants.flatMap((variant,index)=>variant.active===false?[]:[<tr key={variant.sku} data-sku={variant.sku}><th scope="row"><Link href={finishHref(watch,index,arabic)}>{productTitle(watch,variant,arabic)}</Link></th><td>{variant.dial[lang]}</td><td><bdi>{priceLabel(variant,arabic)}</bdi></td></tr>]))}</tbody></table></div></section>}
  <section className="guide-body guide-questions" aria-labelledby="questions"><h2 id="questions">{t('Questions before you order','أسئلة قبل الطلب')}</h2>{guide.questions.map(({question,answer},index)=><section key={question[0]}><h3 id={'question-'+(index+1)}>{question[lang]}</h3><p>{answer[lang]}</p></section>)}</section>
  <aside className="guide-next"><h2 id="next-steps">{t('Continue exploring Diamond Milano','تابع اكتشاف دايموند ميلانو')}</h2><ul><li><Link href="/collection?gender=men">{t('Browse men’s watches in Kuwait','تصفّح الساعات الرجالية في الكويت')}</Link></li><li><Link href="/collection?gender=women">{t('Browse women’s watches in Kuwait','تصفّح الساعات النسائية في الكويت')}</Link></li><li><Link href="/delivery">{t('Ordering, payment and free Kuwait delivery','الطلب والدفع والتوصيل المجاني داخل الكويت')}</Link></li><li><Link href="/contact">{t('Find our shop in Souk Al-Mubarakiya','تعرّف على موقع محلنا في سوق المباركية')}</Link></li></ul>{buyingGuides.filter(g=>g.slug!==guide.slug).map(g=><p key={g.slug}><Link href={guideHref(g.slug,arabic)}>{g.title[lang]}</Link></p>)}</aside>
 </article>;
}
