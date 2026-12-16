'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useState} from 'react';
import {Icon} from './icon';
import {useShop} from './shop';
import {brandLabel,productTitle,firstFinish,finishKey,finishHref,selectedFinishes,priceLabel,watchImage,finishCount,type Watch} from '@/lib/catalogue';
import './catalogue-refinement.css';


export function ProductCard({watch,onWrist=false,variantIndex,choices,headingIdPrefix='watch'}:{watch:Watch;onWrist?:boolean;variantIndex?:number;choices?:number[];headingIdPrefix?:string}) {
  const {catalog,wishlist,compare,toggleWishlist,toggleCompare,arabic,t}=useShop();
  const [chosen,setChosen]=useState<number|null>(null);
  const index=chosen!==null&&choices?.includes(chosen)?chosen:variantIndex??firstFinish(watch);
  const variant=watch.variants[index], key=finishKey(watch,index), link=finishHref(watch,index,arabic);
  const finish=variant.dial[Number(arabic)], title=productTitle(watch,variant,arabic), name=title+' · '+finish;
  const isJustDateEdition=watch.id==='juste'&&['men','women'].includes(variant.gender||'');
  const modelName=title;
  const edition=isJustDateEdition?(variant.gender==='men'?t('Men','رجال'):t('Women','نساء')):variant.edition?.[Number(arabic)];
  const primary=variant.images[0], photo=catalog.details[primary]?.cardImage||watchImage(catalog,watch,index);
  const wrist=variant.wristImage?catalog.images[variant.wristImage]:undefined;
  const saved=wishlist.includes(key),compared=compare.includes(key);
  const sizes='(max-width:700px) 46vw, (max-width:1100px) 30vw, 23vw';
  const brand=brandLabel(variant,arabic);
  function choiceLabel(i:number){
    const finish=watch.variants[i];
    const edition=finish.edition?.[Number(arabic)];
    return [productTitle(watch,finish,arabic),edition,finish.dial[Number(arabic)],finish.sku].filter(Boolean).join(' · ');
  }
  return <article className="product-card" data-sku={variant.sku} data-model={watch.id}>
    <div className="product-card-image">
      <Link href={link} prefetch={false} aria-label={t('View ','اعرض ')+name}>
        <Image className={wrist&&onWrist?'card-editorial-photo':'card-product-photo'} src={wrist&&onWrist?wrist:photo} alt={name} fill sizes={sizes} unoptimized/>
        {wrist&&onWrist&&<small className="card-caption">{t('On the wrist','على المعصم')}</small>}
      </Link>
      <button className={'icon-button card-wish '+(saved?'is-active':'')} aria-label={(saved?t('Remove from wishlist: ','أزل من المفضّلة: '):t('Save to wishlist: ','أضف للمفضّلة: '))+name} aria-pressed={saved} onClick={()=>toggleWishlist(key)}><Icon name="heart" size={18}/></button>
    </div>
    <Link className="product-card-copy" aria-label={t('View ','اعرض ')+name} href={link} prefetch={false}>
      <p className="eyebrow card-brand" aria-hidden={brand?undefined:true}>{brand||'\u00a0'}</p>
      <h3 id={headingIdPrefix+'-'+variant.sku}>{modelName}</h3><p className="card-edition" aria-hidden={edition?undefined:true}>{edition||'\u00a0'}</p><p className="product-card-finish">{finish}</p>
    </Link>
    <div className="card-pricing"><strong><bdi>{priceLabel(variant,arabic)}</bdi></strong><button className="compare-button" aria-label={t('Compare ','قارن ')+name} title={t('Compare','قارن')} aria-pressed={compared} onClick={()=>toggleCompare(key)}><Icon name="compare" size={17}/></button></div>
    {choices&&choices.length>1&&<div className="card-swatches">{choices.slice(0,2).map(i=><button key={watch.variants[i].sku} aria-label={watch.variants[i].dial[Number(arabic)]+' · '+watch.variants[i].sku} aria-pressed={index===i} onClick={()=>setChosen(i)}><Image src={catalog.details[watch.variants[i].images[0]]?.cardImage||watchImage(catalog,watch,i)} width={28} height={32} alt="" unoptimized/></button>)}<label className="card-finish-select"><span>{finishCount(choices.length,arabic)}</span><Icon name="chevron" size={12}/><select value={index} aria-label={t('Choose finish for ','اختر لون ')+title} onChange={e=>setChosen(Number(e.target.value))}>
      {choices.map(i=><option key={watch.variants[i].sku} value={i}>{choiceLabel(i)}</option>)}
    </select></label></div>}
    <Link className="card-view-link" href={link} prefetch={false} aria-label={t('View watch: ','اعرض الساعة: ')+name}>
      {t('View watch','اعرض الساعة')}<Icon name="arrow" size={15}/>
    </Link>
  </article>;
}
export function CompareBar() {
  const {catalog,compare,toggleCompare,t,arabic}=useShop();
  const selections=selectedFinishes(catalog.products,compare);
  if(!selections.length)return null;
  return <aside className="compare-bar" aria-label={t('Your comparison','ساعات المقارنة')}>
    <div className="compare-preview">{selections.map(({watch,variant,index})=><button key={variant.sku} onClick={()=>toggleCompare(finishKey(watch,index))} aria-label={t('Remove ','أزل ')+productTitle(watch,variant,arabic)+' · '+variant.dial[arabic?1:0]}><Image src={catalog.details[variant.images[0]]?.cardImage||watchImage(catalog,watch,index)} alt="" width={44} height={44} unoptimized/><span>×</span></button>)}
      <span className="small">{selections.length}/4 <span className="hide-small">{t('selected','محددة')}</span></span>
    </div><Link className="button" href="/compare">{t('Compare watches','قارن الساعات')}<Icon name="arrow" size={16} style={arabic?{transform:'rotate(180deg)'}:undefined}/></Link>
  </aside>;
}
