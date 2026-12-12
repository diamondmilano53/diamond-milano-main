'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useShop} from './shop';
import {Icon} from './icon';

export function CampaignHero(){
 const {catalog,t,arabic}=useShop(),lang=Number(arabic),content=catalog.settings?.content;
 const choices=[
  {id:'datejust',sku:'DM-002-01',tone:'ivory',eyebrow:['Diamond Milano · Kuwait','دايموند ميلانو · الكويت'],title:['Your time. Your signature.','وقتك. بصمتك.'],copy:['Distinctive watches. A personal choice.','ساعات مميّزة. اختيار يشبهك.'],cta:['Explore watches','استكشف الساعات'],href:'/collection',key:'aplus-r03-v02'},
  {id:'time-me',sku:'DM-001-02',tone:'navy',eyebrow:['TIME ME','TIME ME'],title:['A bolder way to wear time.','طريقة أكثر جرأة لارتداء الوقت.'],copy:['Available at Diamond Milano.','متوفّرة لدى دايموند ميلانو.'],cta:['Shop Time Me','تسوّق تايم مي'],href:'/collection?brand=time-me',key:'aplus-r01-v02'},
  {id:'crash',sku:'DM-003-01',tone:'light',eyebrow:['Sculptural Forms','أشكال منحوتة'],title:['A different shape of time.','شكل مختلف للوقت.'],copy:['Discover the curves and colours of the women’s collection.','اكتشف انحناءات وألوان مجموعة النساء.'],cta:['Explore women’s watches','استكشف ساعات النساء'],href:'/collection?gender=women',key:'aplus-r04-v02'},
  {id:'tank',sku:'DM-004-01',tone:'light',eyebrow:['After Hours','بعد الغروب'],title:['Refined lines. Everyday style.','خطوط أنيقة. أسلوب لكل يوم.'],copy:['Find a signature in the details.','اعثر على بصمتك في التفاصيل.'],cta:['Explore men’s watches','استكشف ساعات الرجال'],href:'/collection?gender=men',key:'aplus-r05-v04b'},
 ];
 const slides=choices.filter(choice=>catalog.products.some(p=>p.published!==false&&p.variants.some(v=>v.sku===choice.sku&&v.active!==false&&(choice.id==='time-me'||v.images.includes(choice.key))&&(choice.id!=='time-me'||v.brand==='time-me'))));
 const active=slides[0];
 if(!active)return null;
 const title=active.id==='datejust'&&content?.heroTitle?[content.heroTitle[lang],content.heroAccent?.[lang]].filter(Boolean).join(' '):active.title[lang];
 const copy=active.id==='datejust'?content?.heroCopy?.[lang]||active.copy[lang]:active.copy[lang];
 const override=active.id==='datejust'?catalog.images[content?.heroImage||'']:undefined;
 const first=active.id==='datejust'&&!override;
 const desktop=arabic?'signature-campaign-desktop-rtl-v3':'signature-campaign-desktop-v3';
 const alt=active.sku+' · '+t('campaign using approved exact-finish artwork','تنسيق إعلاني بالصورة المعتمدة للون المحدّد');
 return <section className={'home-hero retail-hero gulf-campaign campaign-'+active.tone+(active.tone==='light'?' campaign-watch':'')} aria-label={t('Featured watch campaign','حملة الساعة المختارة')} data-campaign-sku={override?undefined:active.sku} data-slide={active.id} data-motion-track="parallax" data-motion-effect="layered-parallax">
  <div className="hero-art">{first?<picture>
   <source media="(max-width:700px), (max-width:1000px) and (max-aspect-ratio:1/1)" srcSet="/editorial/signature-campaign-mobile-v3-540.webp 540w, /editorial/signature-campaign-mobile-v3.webp 1080w" sizes="100vw"/>
   <source srcSet={'/editorial/'+desktop+'-1200.webp 1200w, /editorial/'+desktop+'.webp 2400w'} sizes="100vw"/>
   <img src={'/editorial/'+desktop+'.webp'} alt={alt} width="2400" height="1100" fetchPriority="high"/>
  </picture>:<Image src={override|| (active.id==='time-me'?'/editorial/time-me-dm00102-macro-v2.webp':catalog.images[active.key])} alt={alt} fill sizes={active.tone==='light'?'50vw':'100vw'} unoptimized/>}</div>
  <div className="hero-copy"><p className="eyebrow">{active.eyebrow[lang]}</p><h1>{active.id==='datejust'?<>{content?.heroTitle?.[lang]||t('Your time.','وقتك.')}<br/>{content?.heroAccent?.[lang]||t('Your signature.','بصمتك.')}</>:title}</h1><p>{copy}</p><Link className="button hero-shop-button" href={active.href}>{active.cta[lang]}<Icon name="arrow" size={18}/></Link></div>
 </section>;
}
