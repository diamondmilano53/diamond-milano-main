'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useState} from 'react';
import {Icon} from './icon';
import {useShop} from './shop';
import {brandLabel,productTitle,firstFinish,finishKey,finishHref,selectedFinishes,priceLabel,watchImage,collectionNames,finishCount,type Watch} from '@/lib/catalogue';


export function ProductCard({watch,onWrist=false,variantIndex,choices}:{watch:Watch;onWrist?:boolean;variantIndex?:number;choices?:number[]}) {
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
  return <article className="product-card" data-sku={variant.sku}>
    <div className="product-card-image">
      <Link href={link} prefetch={false} aria-label={t('View ','اعرض ')+name}>
        <Image className={wrist&&onWrist?'card-editorial-photo':'card-product-photo'} src={wrist&&onWrist?wrist:photo} alt={name+(wrist&&onWrist?t(' · styling illustration',' · صورة توضيحية للتنسيق'):primary.startsWith('aplus-')?t(' · approved studio artwork',' · صورة استوديو معتمدة'):'')} fill sizes={sizes} unoptimized/>
        {wrist&&<Image className={'card-original-photo '+(onWrist?'':'secondary-wrist')} src={onWrist?photo:wrist} alt="" fill sizes={sizes} unoptimized/>}
        {wrist&&onWrist&&<small className="card-caption">{t('On the wrist · styling illustration','على المعصم · صورة توضيحية للتنسيق')}</small>}
        {wrist&&<small className="card-caption secondary-caption">{onWrist?t('Product view','صورة المنتج'):t('On the wrist · styling illustration','على المعصم · صورة توضيحية للتنسيق')}</small>}
      </Link>
      <button className={'icon-button card-wish '+(saved?'is-active':'')} aria-label={(saved?t('Remove from wishlist: ','أزل من المفضّلة: '):t('Save to wishlist: ','أضف للمفضّلة: '))+name} aria-pressed={saved} onClick={()=>toggleWishlist(key)}><Icon name="heart" size={18}/></button>
    </div>
    <Link className="product-card-copy" href={link} prefetch={false}>
      <p className="eyebrow">{brandLabel(variant,arabic)||collectionNames[watch.collection]?.[Number(arabic)]||watch.collection}</p>
      <h3>{modelName}</h3>{edition&&<p className="card-edition">{edition}</p>}<p className="product-card-finish">{finish}</p>
    </Link>
    <div className="card-pricing"><strong><bdi>{priceLabel(variant,arabic)}</bdi></strong><button className="compare-button" aria-label={t('Compare ','قارن ')+name} title={t('Compare','قارن')} aria-pressed={compared} onClick={()=>toggleCompare(key)}><Icon name="compare" size={17}/></button></div>
    {choices&&choices.length>1&&<div className="card-swatches">{choices.slice(0,2).map(i=><button key={watch.variants[i].sku} aria-label={watch.variants[i].dial[Number(arabic)]+' · '+watch.variants[i].sku} aria-pressed={index===i} onClick={()=>setChosen(i)}><Image src={catalog.details[watch.variants[i].images[0]]?.cardImage||watchImage(catalog,watch,i)} width={28} height={32} alt="" unoptimized/></button>)}<label className="card-finish-select"><span>{finishCount(choices.length,arabic)}</span><Icon name="chevron" size={12}/><select value={index} aria-label={t('Choose finish for ','اختر لون ')+title} onChange={e=>setChosen(Number(e.target.value))}>
      {choices.map(i=><option key={watch.variants[i].sku} value={i}>{watch.variants[i].dial[Number(arabic)]+' · '+watch.variants[i].sku}</option>)}
    </select></label></div>}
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
