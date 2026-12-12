'use client';
import Image from 'next/image';import Link from 'next/link';import {useEffect,useRef,useState} from 'react';import {useRouter} from 'next/navigation';
import {createPortal} from 'react-dom';
import {brandLabel,productTitle,finishHref,firstFinish,finishKey,genderOf,sameEdition,priceLabel,watchImage,type Crop,type Watch} from '@/lib/catalogue';import {Icon} from './icon';import {useShop} from './shop';import {ProductCard} from './product-card';import {PhotoViewer} from './photo-viewer';import {ClientCare} from './client-care';import {attributeLabel,collectionNames,editorialText,modelSearchNames,missingSpecifications,specificationLabel,specificationRows} from '@/lib/catalogue';
export function DetailPhoto({imageKey,crop,label,markers=false}:{imageKey:string;crop?:Crop;label:string;markers?:boolean}){const {catalog}=useShop(),meta=catalog.details[imageKey]||{width:1000,height:1300},w=meta.width||1000,h=meta.height||1300,size=Math.min(w,h)/(crop?.[2]||1),x=Math.max(0,Math.min(w-size,(crop?.[0]??.5)*w-size/2)),y=Math.max(0,Math.min(h-size,(crop?.[1]??.5)*h-size/2));return <svg className="detail-photo" role="img" aria-label={label} viewBox={crop?[x,y,size,size].join(' '):[0,0,w,h].join(' ')}><image href={catalog.images[imageKey]} width={w} height={h}/>{markers&&[meta.dialCrop||[.5,.5,1],meta.braceletCrop||[.5,.3,1]].map((point,i)=><g key={i}><circle cx={point[0]*w} cy={point[1]*h} r={Math.min(w,h)*.035} fill="#203c2c" stroke="white" strokeWidth="2"/><text x={point[0]*w} y={point[1]*h} fontSize={Math.min(w,h)*.035} fill="white" textAnchor="middle" dominantBaseline="central">{i+1}</text></g>)}</svg>}

export function WatchDetail({watch:initialWatch, initialVariant}:{watch:Watch; initialVariant?:number}) {
  const {catalog,arabic,t,addCart,toggleWishlist,wishlist,compare,toggleCompare,notify,primaryWhatsApp}=useShop();
  const watch=catalog.products.find(p=>p.id===initialWatch.id)||initialWatch;
  const router=useRouter();
  const [index,setIndex]=useState(initialVariant??firstFinish(watch));
  const [photo,setPhoto]=useState(0), [quantity,setQuantity]=useState('1'), [sticky,setSticky]=useState(false);
  const quantityInput=useRef<HTMLInputElement>(null), mainAction=useRef<HTMLButtonElement>(null);
  const galleryRoot=useRef<HTMLDivElement>(null);
  const informationRoot=useRef<HTMLDivElement>(null);
  const variant=watch.variants[index], lang=Number(arabic), title=productTitle(watch,variant,arabic);
  const brand=brandLabel(variant,arabic), finish=variant.dial[lang], price=priceLabel(variant,arabic);
  const a=variant.aplus, key=finishKey(watch,index), group=genderOf(watch,variant);
  const gallery=[...new Set([...variant.images,a?.bannerImage,a?.detailImage].filter((id):id is string=>Boolean(id&&catalog.images[id])))];
  const srcKey=gallery[photo]||variant.images[0], meta=catalog.details[srcKey];
  const studio=(imageKey:string)=>imageKey.startsWith('aplus-');
  const maxQuantity=Math.min(99,variant.stock??99);
  const related=catalog.products.filter(p=>p.published!==false&&p.id!==watch.id)
    .map(p=>({watch:p,index:p.variants.findIndex(v=>v.active!==false&&genderOf(p,v)===group)}))
    .filter(item=>item.index>=0).sort((a,b)=>Number(b.watch.collection===watch.collection)-Number(a.watch.collection===watch.collection)).slice(0,4);
  const band=attributeLabel(watch.specs.bandStyle,arabic);
  const missing=missingSpecifications(variant);
  const specifications=[
    [t('Selected finish','اللون المختار'),finish],
    [t('Bracelet / strap style','شكل السوار / الحزام'),band], ...specificationRows(variant,arabic)
  ].filter(([,value])=>value);
  useEffect(()=>{
    const button=mainAction.current;if(!button)return;
    const observer=new IntersectionObserver(([entry])=>setSticky(!entry.isIntersecting),{rootMargin:'-80px 0px 0px',threshold:0});
    observer.observe(button);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{document.title=title+' · '+finish+' · Diamond Milano'},[title,finish]);
  useEffect(()=>{
    const element=informationRoot.current;if(!element)return;
    const observer=new ResizeObserver(()=>element.style.setProperty('--information-height',element.offsetHeight+'px'));
    observer.observe(element);return()=>observer.disconnect();
  },[]);
  function select(i:number){setIndex(i);setPhoto(0);setQuantity('1');router.replace(finishHref(watch,i),{scroll:false})}
  function showPhoto(i:number){setPhoto(i);requestAnimationFrame(()=>galleryRoot.current?.scrollIntoView({block:'start',behavior:'instant'}))}
  function add(){
    if(variant.active===false||variant.stock===0||!quantityInput.current?.reportValidity())return;
    const value=Number(quantity);
    if(!Number.isInteger(value)||value<1||value>maxQuantity){notify(t('Check the quantity for this finish.','تحقق من كمية هذا اللون.'));return}
    addCart(watch.id,index,value);
  }
  const action=variant.stock===0?t('Currently unavailable','غير متوفّرة حالياً'):t('Add to Bag','أضف إلى الحقيبة');
  const quote=[brand,title,finish,variant.sku].filter(Boolean).join(' · ');
  const dial=a?.dialImage, bracelet=a?.braceletImage;
  return <div className="container product-page" data-selected-sku={variant.sku}>
    <nav className="breadcrumbs" aria-label={t('Breadcrumb','مسار التنقل')}><Link href="/collection">{t('All watches','كل الساعات')}</Link>{group!=='review'&&<><span>/</span><Link href={'/collection?gender='+group}>{attributeLabel(group,arabic)}</Link></>}<span>/</span><Link href={'/collection?collection='+encodeURIComponent(watch.collection)}>{collectionNames[watch.collection]?.[lang]||watch.collection}</Link></nav>
    <div className="product-layout"><div className="product-gallery product-gallery-stack" ref={galleryRoot}>
      <PhotoViewer key={srcKey} src={catalog.images[srcKey]||watchImage(catalog,watch,index)} label={title+' · '+finish} sku={variant.sku} width={meta?.width||1200} height={meta?.height||1500} studio={studio(srcKey)} stack={gallery.filter(id=>id!==srcKey).map((id,i)=>({src:catalog.images[id],label:title+' · '+finish+' · '+t('Image ','الصورة ')+new Intl.NumberFormat(arabic?'ar':'en').format(i+2),width:catalog.details[id]?.width||1200,height:catalog.details[id]?.height||1500,studio:studio(id)}))}/>
      <div className="product-thumbnails" aria-label={t('Product views','صور المنتج')}>{gallery.map((id,i)=>
        <button key={id} aria-label={(studio(id)?t('Studio image','صورة استوديو'):t('Product image','صورة المنتج'))+' '+new Intl.NumberFormat(arabic?'ar':'en').format(i+1)} aria-pressed={i===photo} onClick={()=>showPhoto(i)}>
          <Image src={catalog.details[id]?.cardImage||catalog.images[id]} alt="" fill sizes="70px" unoptimized/>
        </button>)}</div>
    </div><div className="product-information" ref={informationRoot}>
      <p className="eyebrow">{[brand||collectionNames[watch.collection]?.[lang]||watch.collection,group==='review'?'':attributeLabel(group,arabic),variant.alsoUnisex?t('Unisex','للجنسين'):''].filter(Boolean).join(' · ')}</p><h1>{title}</h1>
      <p className="product-price"><bdi>{price}</bdi></p>
      <div className="finish-heading"><span>{t('Selected finish','اللون المختار')}</span><strong>{finish}</strong></div>
      <div className="finish-options" role="group" aria-label={t('Choose a colour finish','اختر اللون')}>{watch.variants.map((v,i)=>v.active!==false&&sameEdition(watch,v,variant)&&
        <button key={v.sku} aria-label={v.dial[lang]+' · '+v.sku} title={v.dial[lang]+' · '+v.sku} aria-pressed={index===i} onClick={()=>select(i)}>
          <Image src={catalog.details[v.images[0]]?.cardImage||watchImage(catalog,watch,i)} alt="" width={52} height={60} unoptimized/>
          {index===i&&<span><Icon name="check" size={12}/></span>}
        </button>)}</div>
      <div className="purchase-row"><div className="product-purchase"><label htmlFor="watch-quantity">{t('Quantity','الكمية')}</label>
        <div className="quantity-control"><button aria-label={t('Decrease quantity','تقليل الكمية')} disabled={Number(quantity)<=1} onClick={()=>setQuantity(String(Math.max(1,Number(quantity)-1)))}><Icon name="minus" size={15}/></button>
          <input ref={quantityInput} id="watch-quantity" required type="number" inputMode="numeric" step="1" min="1" max={maxQuantity} value={quantity} onChange={e=>setQuantity(e.target.value)}/>
          <button aria-label={t('Increase quantity','زيادة الكمية')} disabled={Number(quantity)>=maxQuantity} onClick={()=>setQuantity(String(Math.min(maxQuantity,Number(quantity)+1)))}><Icon name="plus" size={15}/></button></div></div>
        <button ref={mainAction} className="button primary-purchase" onClick={add} disabled={variant.stock===0}>{action}<Icon name="bag" size={18}/></button>
      </div>
      {variant.price==null&&<a className="text-link" data-testid="price-inquiry" href={primaryWhatsApp+'?text='+encodeURIComponent(t('Please confirm price and availability for ','يرجى تأكيد السعر والتوافر لـ ')+quote)} target="_blank" rel="noreferrer">{t('Check price & availability','تحقّق من السعر والتوافر')} ↗</a>}
      <div className="product-secondary-actions">
        <button className="text-link" aria-pressed={wishlist.includes(key)} onClick={()=>toggleWishlist(key)}><Icon name="heart" size={17}/>{wishlist.includes(key)?t('Saved to wishlist','في المفضّلة'):t('Save to wishlist','أضف للمفضّلة')}</button>
        <button className="text-link" aria-pressed={compare.includes(key)} onClick={()=>toggleCompare(key)}><Icon name="compare" size={17}/>{t('Compare','قارن')}</button>
        {compare.includes(key)&&<Link className="text-link" href="/compare">{t('View comparison','عرض المقارنة')}</Link>}
      </div>
      <ClientCare compact/>
      <details className="specifications" open><summary>{t('Product details','تفاصيل المنتج')}<Icon name="plus" size={16}/></summary>
        <dl>{specifications.map(([label,value])=><div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
        {missing.length>0&&<div className="product-information-gap" data-missing-specs={missing.length}><p className="small">{t('These details are not yet provided for this finish: ','لم تُقدَّم بعد المعلومات التالية لهذه النسخة: ')}{missing.map(field=>specificationLabel(field,arabic)).join(arabic?'، ':', ')}. {t('Please ask our team before ordering.','يرجى سؤال فريقنا قبل الطلب.')}</p><a className="text-link" href={primaryWhatsApp+'?text='+encodeURIComponent(t('Please send product specifications, sizing and warranty terms for ','يرجى إرسال المواصفات والمقاس وشروط الضمان لـ ')+quote)} target="_blank" rel="noreferrer">{t('Ask about this watch','اسأل عن هذه الساعة')} ↗</a></div>}
        <a className="text-link finish-share" href={finishHref(watch,index)}>{t('Link to this finish','رابط هذا اللون')} ↗</a>
      </details>
    </div></div>
    <section className="finish-aplus product-story" data-sku={variant.sku}>
      <div className="story-text"><p className="eyebrow">{finish}</p><h2>{(a?.headline?.[0]&&modelSearchNames(watch).includes(a.headline[0])?title:a?.headline?.[lang])||t('Dial and bracelet','الميناء والسوار')}</h2>
      <p>{editorialText(a?.description?.[lang]?a.description:watch.description,arabic)}</p></div>
      <div className="detail-studies">{[[dial,a?.dialCrop||catalog.details[dial||'']?.dialCrop,t('Dial detail','تفاصيل الميناء'),'dial'],[bracelet,a?.braceletCrop||catalog.details[bracelet||'']?.braceletCrop,band,'bracelet']].map(([id,crop,caption,role])=>typeof id==='string'&&catalog.images[id]&&
        <figure key={String(role)} data-detail-role={String(role)} data-photo={id}><DetailPhoto imageKey={id} crop={crop as Crop|undefined} label={String(caption)+' · '+finish+' · '+t('detail crop','لقطة مقتطعة')}/><figcaption>{String(caption)} · {t('detail crop','لقطة مقتطعة')}</figcaption></figure>)}</div>
      {a?.backImage&&catalog.images[a.backImage]&&<figure className="back-view"><Image src={catalog.images[a.backImage]} width={640} height={640} alt={t('Caseback','ظهر العلبة')+' · '+finish} unoptimized/></figure>}
      {variant.wristImage&&catalog.images[variant.wristImage]&&<details className="wrist-study"><summary>{t('On the wrist · styling illustration','على المعصم · صورة توضيحية للتنسيق')}</summary><Image src={catalog.images[variant.wristImage]} alt={title+' · '+finish} width={960} height={640} unoptimized/></details>}
    </section>
    {related.length>0&&<section className="section related-section"><div className="section-heading"><h2>{t('Related watches','ساعات ذات صلة')}</h2></div><div className="related-grid">{related.map(item=><ProductCard key={item.watch.id} watch={item.watch} variantIndex={item.index}/>)}</div></section>}
    {sticky&&createPortal(<aside className="sticky-purchase" aria-label={t('Purchase selected finish','شراء اللون المختار')}><div><strong>{finish}</strong><small><bdi>{price}</bdi></small></div><button className="button" onClick={add} disabled={variant.stock===0}>{action}<Icon name="bag" size={16}/></button></aside>,document.body)}
  </div>;
}
