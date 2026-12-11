'use client';
import Image from 'next/image';
import Link from 'next/link';
import {Icon} from './icon';
import {useShop} from './shop';
import {firstFinish,finishKey,finishHref,selectedFinishes,priceLabel,watchImage,sameEdition,type Watch} from '@/lib/catalogue';

export function ProductCard({watch,onWrist=true,variantIndex}:{watch:Watch;onWrist?:boolean;variantIndex?:number}) {
  const {catalog,wishlist,compare,toggleWishlist,toggleCompare,arabic,t}=useShop();
  const index=variantIndex??firstFinish(watch), variant=watch.variants[index];
  const key=finishKey(watch,index), link=finishHref(watch,index);
  const finish=variant.dial[arabic?1:0], name=watch.name+' · '+finish;
  const photo=catalog.details[variant.images[0]]?.cardImage||watchImage(catalog,watch,index);
  const wrist=onWrist&&variant.wristImage?catalog.images[variant.wristImage]:undefined;
  const saved=wishlist.includes(key),compared=compare.includes(key);
  const sizes='(max-width:640px) 48vw, (max-width:1100px) 32vw, 25vw';
  return <article className="product-card" data-sku={variant.sku}>
    <div className="product-card-image">
      <Link href={link} prefetch={false} aria-label={t('View ','اعرض ')+name}>
        <Image className={wrist?'card-editorial-photo':'card-product-photo'} src={wrist||photo} alt={name} fill sizes={sizes} unoptimized/>
        {wrist&&<Image className="card-original-photo" src={photo} alt="" fill sizes={sizes} unoptimized/>}
      </Link>
      {watch.isNew&&<span className="new-label">{t('NEW','جديد')}</span>}
      <button className={'icon-button card-wish '+(saved?'is-active':'')} aria-label={(saved?t('Remove from wishlist: ','أزل من المفضّلة: '):t('Save to wishlist: ','أضف للمفضّلة: '))+name} aria-pressed={saved} onClick={()=>toggleWishlist(key)}><Icon name="heart" size={19}/></button>
      <button className={'compare-button '+(compared?'is-active':'')} aria-pressed={compared} onClick={()=>toggleCompare(key)}><Icon name="compare" size={16}/><span>{t('Compare','قارن')}</span></button>
    </div>
    <Link className="product-card-copy" href={link} prefetch={false}>
      <p className="eyebrow">{variant.edition?.[arabic?1:0]||watch.collection}</p>
      <h3>{watch.name}</h3><p className="product-card-finish">{finish}</p>
      <div className="product-card-meta"><strong>{priceLabel(variant,arabic)}</strong><span>{variantIndex==null?watch.variants.filter(v=>v.active!==false&&sameEdition(watch,v,variant)).length+' '+t('finishes','ألوان'):variant.sku}</span></div>
    </Link>
  </article>;
}
export function CompareBar() {
  const {catalog,compare,toggleCompare,t,arabic}=useShop();
  const selections=selectedFinishes(catalog.products,compare);
  if(!selections.length)return null;
  return <aside className="compare-bar" aria-label={t('Your comparison','ساعات المقارنة')}>
    <div className="compare-preview">{selections.map(({watch,variant,index})=><button key={variant.sku} onClick={()=>toggleCompare(finishKey(watch,index))} aria-label={t('Remove ','أزل ')+watch.name+' · '+variant.dial[arabic?1:0]}><Image src={catalog.details[variant.images[0]]?.cardImage||watchImage(catalog,watch,index)} alt="" width={44} height={44} unoptimized/><span>×</span></button>)}
      <span className="small">{selections.length}/4 <span className="hide-small">{t('selected','محددة')}</span></span>
    </div><Link className="button" href="/compare">{t('Compare watches','قارن الساعات')}<Icon name="arrow" size={16} style={arabic?{transform:'rotate(180deg)'}:undefined}/></Link>
  </aside>;
}
