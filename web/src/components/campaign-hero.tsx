'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useShop} from './shop';
import {Icon} from './icon';
import {WatchPickerLoader} from './watch-picker-loader';
import {productTitle} from '@/lib/catalogue';
import {motionDisabled} from '@/lib/motion-review';
import './campaign-film.css';

const filmPath='/films/diamond-milano-motion-v6';

function CampaignFilm({onError}:{onError:()=>void}){
 const video=useRef<HTMLVideoElement>(null);
 const {t}=useShop();
 const [loading,setLoading]=useState(false);
 useEffect(()=>{
  const player=video.current;
  if(!player)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,attempt=0,delay=0,deadline=0;
  const clearTimers=()=>{
   window.clearTimeout(delay);
   window.clearTimeout(deadline);
  };
  const finish=()=>{
   clearTimers();
   setLoading(false);
  };
  const sync=()=>{
   const current=++attempt;
   finish();
   if(reduced.matches||motionDisabled('video')||!visible||document.hidden){
    player.pause();
    return;
   }
   if(player.readyState<player.HAVE_FUTURE_DATA){
    delay=window.setTimeout(()=>setLoading(true),180);
    // Leave the poster and shopping link usable even if the network stalls.
    deadline=window.setTimeout(finish,10000);
   }
   const settled=()=>{if(attempt===current)finish()};
   void player.play().then(settled,settled);
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  observer.observe(player);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  return ()=>{
   attempt++;
   clearTimers();
   observer.disconnect();
   reduced.removeEventListener('change',sync);
   document.removeEventListener('visibilitychange',sync);
   player.pause();
  };
 },[]);
 return <>
  <link rel="preload" as="image" href={filmPath+'.webp'} fetchPriority="high"/>
  <video ref={video} aria-hidden="true" muted playsInline loop preload="none"
    poster={filmPath+'.webp'} disablePictureInPicture>
   <source media="(max-aspect-ratio: 1/1)" src={filmPath+'-mobile.mp4?v=2'} type="video/mp4"/>
   <source src={filmPath+'.mp4'} type="video/mp4" onError={onError}/>
  </video>
  {loading&&<WatchPickerLoader label={t('Loading the Diamond Milano film','جارٍ تحميل فيديو دايموند ميلانو')}/>}
 </>;
}

export function CampaignHero(){
 const [filmFailed,setFilmFailed]=useState(false);
 const {catalog,t,arabic}=useShop(),lang=Number(arabic),content=catalog.settings?.content;
 const choices=[
  {id:'datejust',sku:'DM-002-01',tone:'ivory',eyebrow:['Diamond Milano · Kuwait','دايموند ميلانو · الكويت'],title:['Watches in Kuwait. Diamond Milano.','ساعات في الكويت. دايموند ميلانو.'],copy:['Men’s and women’s watches. Choose your colour. Free delivery across Kuwait.','ساعات رجالية ونسائية. اختر لونك. توصيل مجاني إلى جميع مناطق الكويت.'],cta:['Explore watches','استكشف الساعات'],href:'/collection',key:'aplus-r03-v02'},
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
 const film=first&&!filmFailed;
 const desktop=arabic?'signature-campaign-desktop-rtl-v3':'signature-campaign-desktop-v3';
 const sourceWatch=catalog.products.find(w=>w.variants.some(v=>v.sku===active.sku));
 const sourceVariant=sourceWatch?.variants.find(v=>v.sku===active.sku);
 const alt=sourceWatch&&sourceVariant?productTitle(sourceWatch,sourceVariant,arabic)+' · '+sourceVariant.dial[lang]:active.eyebrow[lang];
 return <section className={'home-hero retail-hero gulf-campaign campaign-'+(film?'film':active.tone)+(active.tone==='light'?' campaign-watch':'')} aria-label={t('Featured watch campaign','حملة الساعة المختارة')} data-campaign-sku={override||film?undefined:active.sku} data-slide={film?'film':active.id} data-motion-track="parallax" data-motion-effect="layered-parallax">
  <div className="hero-art">{film?<CampaignFilm onError={()=>setFilmFailed(true)}/>:first?<picture>
   <source media="(max-width:700px), (max-width:1000px) and (max-aspect-ratio:1/1)" srcSet="/editorial/signature-campaign-mobile-v3-540.webp 540w, /editorial/signature-campaign-mobile-v3.webp 1080w" sizes="100vw"/>
   <source srcSet={'/editorial/'+desktop+'-1200.webp 1200w, /editorial/'+desktop+'.webp 2400w'} sizes="100vw"/>
   <img src={'/editorial/'+desktop+'.webp'} alt={alt} width="2400" height="1100" fetchPriority="high"/>
  </picture>:<Image src={override|| (active.id==='time-me'?'/editorial/time-me-dm00102-macro-v2.webp':catalog.images[active.key])} alt={alt} fill sizes={active.tone==='light'?'50vw':'100vw'} unoptimized/>}</div>
  <div className="hero-copy"><span className="eyebrow">{active.eyebrow[lang]}</span><h1 id="watches-in-kuwait">{active.id==='datejust'?<>{content?.heroTitle?.[lang]||t('Watches in Kuwait.','ساعات في الكويت.')}<br/>{' '}{content?.heroAccent?.[lang]||t('Diamond Milano.','دايموند ميلانو.')}</>:title}</h1><span className="hero-summary">{copy}</span><Link className="button hero-shop-button" href={active.href}>{active.cta[lang]}<Icon name="arrow" size={18}/></Link></div>
 </section>;
}
