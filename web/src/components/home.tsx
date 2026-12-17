'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useShop} from './shop';
import {Icon} from './icon';
import {ProductCard} from './product-card';
import {ClientCare} from './client-care';
import {ForThemCampaigns,BrandDiscovery,TimeMeCampaign} from './campaign-merchandising';
import {availableStartingPrices} from '@/lib/launch-pricing';
import {CampaignHero} from './campaign-hero';
import {HomeMotion,MotionLines,SidewaysSignature,ScrollWatchStory,ArcWatchCarousel} from './scroll-experience';
import {productTitle,watchImage,collectionNames,sameEdition,type Pair} from '@/lib/catalogue';
import {shoppingShortcuts,featuredFinishes,collectionFeatures,actualPriceBands} from '@/lib/home-merchandising';

import {HomeWatchGuides} from './watch-guides';
import {arabicHomeLead} from '@/lib/homepage';
import type {GuideSummary} from '@/lib/guide-links';

export function Home({guideLinks=[]}:{guideLinks?:GuideSummary[]}) {
  const {catalog,t,arabic}=useShop(),lang=Number(arabic),content=catalog.settings?.content;
  const copy=(override:Pair|undefined,en:string,ar:string)=>override?.[lang]||t(en,ar);
  const shortcuts=shoppingShortcuts(catalog),featured=featuredFinishes(catalog.products),features=collectionFeatures(catalog),bands=actualPriceBands(catalog.products);
  const prices=availableStartingPrices(catalog.products);
  const number=new Intl.NumberFormat(arabic?'ar-KW':'en-KW',{maximumFractionDigits:3});
  function startingPrice(key:string){
    const fils=key==='men'||key==='women'?prices[key]:null;
    if(fils===null)return null;
    const price=number.format(fils/1000);
    return <small className="shortcut-price">{t('From '+price+' KD','من '+price+' د.ك')}</small>;
  }
  const giftImageAvailable=catalog.products.some(p=>p.published!==false&&p.variants.some(v=>v.sku==='DM-003-01'&&v.active!==false&&v.images.includes('aplus-r04-v02')));
  return <HomeMotion>
    <CampaignHero/>
    <div id="cookie-preferences-home"/>
    {arabic&&<p className="container home-shopping-lead">{arabicHomeLead}</p>}
    <div className="container home-section-navigation"><nav className="breadcrumbs" aria-label={t('Breadcrumb','مسار التنقل')}><ol><li aria-current="page">{t('Home','الرئيسية')}</li></ol></nav><nav aria-label={t('On this page','في هذه الصفحة')}><a href="#featured-heading">{t('Featured styles','تصاميم مختارة')}</a><a href="#signature-in-motion">{t('Explore finishes','استكشف الألوان')}</a><a href="#watch-shopping-kuwait">{t('Buying guides','أدلة الشراء')}</a></nav></div>
    <section className="container shopping-section" id="categories" aria-labelledby="shortcuts-heading">
      <div className="section-heading"><h2 id="shortcuts-heading">{t('Find your next watch','اعثر على ساعتك القادمة')}</h2><Link className="text-link" href="/collection">{t('All watches','كل الساعات')}<Icon name="arrow" size={17}/></Link></div>
      <div className="shopping-shortcuts">{shortcuts.map(({key,label,row,href})=><Link className="shopping-shortcut" key={key} href={href} data-shortcut={key} data-sku={row.variant.sku}>
        <div><Image src={['men','women'].includes(key)?'/editorial/category-'+key+'-portrait-v1.webp':catalog.details[row.variant.images[0]]?.cardImage||watchImage(catalog,row.watch,row.index)} alt="" width={250} height={280} sizes="(max-width:700px) 29vw, 15vw" unoptimized/></div>
        <span>{label[lang]}<Icon name="arrow" size={15}/></span>
        {startingPrice(key)}
      </Link>)}</div>
    </section>
    <ClientCare/>


    {giftImageAvailable&&<aside className="container gulf-gift-banner"><div><p className="eyebrow">{t('Gift ideas','أفكار هدايا')}</p><h2 id="watch-gift-ideas">{t('A moment worth marking.','لحظة تستحق أن تُخلَّد.')}</h2><p>{t('Choose a watch with someone special in mind.','اختر ساعة لشخص له مكانة خاصة.')}</p><Link className="button" href="/collection?edit=gifts">{t('Explore gift ideas','استكشف أفكار الهدايا')}<Icon name="arrow" size={17}/></Link></div><div className="gift-banner-art"><picture style={{display:'contents'}}>{catalog.details['aplus-r04-v02']?.cardImage&&<source media="(max-width:700px)" srcSet={catalog.details['aplus-r04-v02'].cardImage}/>}<source srcSet="/catalogue/aplus-r04-v02-banner-450.webp 450w, /catalogue/aplus-r04-v02-banner-900.webp 900w" sizes="(max-width:700px) 50vw, 28vw"/><Image src="/catalogue/aplus-r04-v02-banner-900.webp" alt={t('Crash · gold and black finish · DM-003-01','كراش · لون ذهبي وأسود · DM-003-01')} width={1122} height={1402} sizes="(max-width:700px) 50vw, 28vw" unoptimized/></picture></div></aside>}

    {featured.length>0&&<section className="section featured-section container" aria-labelledby="featured-heading">
      <div className="section-heading"><div><p className="eyebrow">{t('Selected by Diamond Milano','مختارات دايموند ميلانو')}</p><h2 id="featured-heading">{t('Featured watches','ساعات مختارة')}</h2></div><Link className="text-link" href="/collection?edit=bestsellers">{t('Browse featured watches','تصفّح الساعات المختارة')}<Icon name="arrow" size={17}/></Link></div>
      <div className="featured-grid">{featured.map(({watch,index,variant})=><ProductCard headingIdPrefix="featured" key={variant.sku} watch={watch} variantIndex={index} choices={watch.variants.map((v,i)=>v.active!==false&&sameEdition(watch,v,variant)?i:-1).filter(i=>i>=0)}/>)}</div>
    </section>}

    <ForThemCampaigns/>
    <SidewaysSignature/>
    <ScrollWatchStory/>

    {features.length>0&&<section id="collection-features" className="container collection-features" data-motion-effect="stacking-cards" aria-label={t('Explore the collections','استكشف المجموعات')}>{features.map(feature=><section aria-labelledby={'collection-'+feature.collection.toLowerCase().replaceAll(' ','-')} key={feature.collection} data-motion-track="zoom" data-motion-effect="3d-card-zoom" className={'collection-poster tone-'+feature.tone}>
      <div className="collection-poster-art"><Image src={feature.image} alt={productTitle(feature.row.watch,feature.row.variant,arabic)+' · '+feature.row.variant.dial[lang]} width={feature.width} height={feature.height} sizes="(max-width:700px) 94vw, 46vw" unoptimized/></div>
      <div className="collection-poster-copy"><p className="eyebrow">{collectionNames[feature.collection][lang]}</p><h2 id={'collection-'+feature.collection.toLowerCase().replaceAll(' ','-')}>{feature.title[lang]}</h2><Link className="text-link" href={feature.href}>{feature.cta[lang]}<Icon name="arrow" size={17}/></Link></div>
    </section>)}</section>}
    <ArcWatchCarousel/>

    {bands.length>0&&<section className="container section price-band-section"><div className="section-heading"><h2 id="watch-price-ranges">{t('Find your price range','اختر نطاق السعر')}</h2></div><div className="price-band-grid">{bands.map(band=><Link className="price-band" href={'/collection?min='+band.min+'&max='+band.max} key={band.min}><bdi>KWD {band.min} – {band.max}</bdi><Icon name="arrow" size={18}/></Link>)}</div></section>}

    <section id="our-story-feature" className="container section brand-editorial-section"><div className="brand-editorial brand-editorial-blue">
      {content?.bannerImage&&catalog.images[content.bannerImage]?<Image src={catalog.images[content.bannerImage]} alt={t('Diamond Milano watch collection','مجموعة ساعات دايموند ميلانو')} width={2400} height={1200} unoptimized/>:<picture><source media="(max-width:700px)" srcSet="/editorial/datejust-dm00201-editorial-blue-mobile-v2-540.webp 540w, /editorial/datejust-dm00201-editorial-blue-mobile-v2.webp 1080w" sizes="100vw"/><source srcSet="/editorial/datejust-dm00201-editorial-blue-v2-1200.webp 1200w, /editorial/datejust-dm00201-editorial-blue-v2.webp 2400w" sizes="100vw"/>
        <img src="/editorial/datejust-dm00201-editorial-blue-v2.webp" width="2400" height="1200" alt={t('DM-002-01 · patterned blue dial and silver-tone bracelet on a midnight-blue stage','DM-002-01 · ميناء أزرق منقوش وسوار بلون فضي على منصة زرقاء داكنة')} loading="lazy"/>
      </picture>}
      <div><p className="eyebrow">{t('Our story','حكايتنا')}</p><h2 id="diamond-milano-story"><MotionLines lines={[t('A watch that feels','ساعة'),t('like you.','تشبهك.')]} /></h2><p>{copy(content?.storyCopy,'From everyday favourites to distinctive shapes, explore the details that catch your eye. Our Kuwait team can help you choose a finish and check availability.','من التصاميم اليومية إلى الأشكال المميّزة، اكتشف التفاصيل التي تلفت نظرك. يساعدك فريقنا في الكويت على اختيار اللون والتحقّق من التوافر.')}</p><Link className="text-link" href="/our-story">{t('Meet Diamond Milano','تعرّف على دايموند ميلانو')}<Icon name="arrow" size={17}/></Link></div>
    </div></section>

    <BrandDiscovery/>
    <TimeMeCampaign/>
    <HomeWatchGuides guides={guideLinks}/>
  </HomeMotion>;
}
