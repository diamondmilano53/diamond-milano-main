'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useShop} from './shop';
import {Icon} from './icon';
import {brandNames,productTitle,watchImage,genderOf} from '@/lib/catalogue';
import {shoppingShortcuts} from '@/lib/home-merchandising';

function ModelArtwork({audience,alt}:{audience:'men'|'women';alt:string}){
 const base='/editorial/model-'+audience+'-campaign';
 return <picture className="model-campaign-art"><source media="(max-width:700px)" srcSet={base+'-mobile-v1-540.webp 540w, '+base+'-mobile-v1.webp 1080w'} sizes="100vw"/><source srcSet={base+'-v1-780.webp 780w, '+base+'-v1.webp 1560w'} sizes="50vw"/><img src={base+'-v1.webp'} width="1560" height="1000" alt={alt} loading="lazy"/></picture>
}
export function ForThemCampaigns(){
 const {catalog,t,arabic}=useShop(),choices=shoppingShortcuts(catalog).filter(item=>['men','women'].includes(item.key));
 return <section className="container section for-them-section" aria-labelledby="for-them-heading"><div className="section-heading"><h2 id="for-them-heading">{t('Find your signature','اعثر على بصمتك')}</h2></div><div className="for-them-grid">{choices.map(item=>{
  const audience=item.key as 'men'|'women',campaign=item.row.variant.sku===(audience==='men'?'DM-002-01':'DM-003-01')&&genderOf(item.row.watch,item.row.variant)===audience;
  const alt=productTitle(item.row.watch,item.row.variant,arabic)+' · '+item.row.variant.dial[Number(arabic)]+' · '+item.row.variant.sku;
  return <Link href={item.href} className={'for-them-card '+(campaign?'for-them-campaign':'')} key={item.key} data-campaign-sku={item.row.variant.sku}>{campaign?<ModelArtwork audience={audience} alt={alt}/>:<div><Image src={watchImage(catalog,item.row.watch,item.row.index)} alt={alt} width={652} height={815} sizes="50vw" unoptimized/></div>}<span><strong>{audience==='men'?t('For him','له'):t('For her','لها')}</strong><span className="text-link">{t('Explore watches','استكشف الساعات')}<Icon name="arrow" size={18}/></span></span></Link>
 })}</div></section>
}
export function BrandDiscovery(){
 const {catalog,t,arabic}=useShop();
 const choices=Object.entries(brandNames).flatMap(([key,name])=>{
  const preferred=key==='time-me'?'DM-001-02':'DM-002-01';
  const rows=catalog.products.filter(p=>p.published!==false).flatMap(watch=>watch.variants.flatMap((variant,index)=>variant.active!==false&&variant.brand===key?[{watch,variant,index}]:[]));
  const row=rows.find(row=>row.variant.sku===preferred)||rows[0];return row?[{key,name,row}]:[];
 });
 return <section className="brand-discovery" aria-labelledby="brands-heading"><div className="container"><div className="section-heading"><h2 id="brands-heading">{t('Shop by Brand','تسوّق حسب العلامة')}</h2><Link className="text-link" href="/collection">{t('All watches','كل الساعات')}<Icon name="arrow" size={17}/></Link></div><div className="brand-discovery-grid">{choices.map(({key,name,row})=><Link key={key} className="brand-discovery-card" href={'/collection?brand='+key} data-brand={key}><div><picture>{catalog.details[row.variant.images[0]]?.cardImage&&<source media="(max-width:700px)" srcSet={catalog.details[row.variant.images[0]].cardImage}/>}<Image src={watchImage(catalog,row.watch,row.index)} alt={name[Number(arabic)]+' · '+row.variant.dial[Number(arabic)]+' · '+row.variant.sku} width={600} height={540} sizes="(max-width:700px) 43vw, 45vw" unoptimized/></picture></div><span>{key==='diamond-milano'?<Image src="/brand.svg" width={150} height={61} alt={name[Number(arabic)]}/>:<Image src="/brands/time-me-logo-v1.webp" width={1000} height={317} alt={name[Number(arabic)]} unoptimized/>}<Icon name="arrow" size={20}/></span></Link>)}</div></div></section>
}
export function TimeMeCampaign(){
 const {catalog,t,arabic}=useShop(),skus=['DM-001-01','DM-001-02','DM-001-03'];
 if(!skus.every(sku=>catalog.products.some(p=>p.published!==false&&p.variants.some(v=>v.active!==false&&v.sku===sku&&v.brand==='time-me'))))return null;
 const desktop='/editorial/time-me-three-finishes'+(arabic?'-rtl':'')+'-v1';
 return <section className="time-me-feature time-me-trio" aria-labelledby="time-me-heading"><picture className="time-me-trio-art"><source media="(max-width:700px)" srcSet="/editorial/time-me-three-finishes-mobile-v1-540.webp 540w, /editorial/time-me-three-finishes-mobile-v1.webp 1080w" sizes="100vw"/><source srcSet={desktop+'-1200.webp 1200w, '+desktop+'.webp 2400w'} sizes="100vw"/><img src={desktop+'.webp'} width="2400" height="1000" loading="lazy" alt={t('Time Me · black/red, blue/red and blue/black finishes · DM-001-01, DM-001-02 and DM-001-03','تايم مي · ألوان أسود وأحمر، أزرق وأحمر، أزرق وأسود · DM-001-01 وDM-001-02 وDM-001-03')}/></picture><div className="time-me-copy"><p className="eyebrow" lang="en">TIME ME</p><h2 id="time-me-heading">{t('A bolder way to wear time.','طريقة أكثر جرأة لارتداء الوقت.')}</h2><p>{t('Available at Diamond Milano.','متوفّرة لدى دايموند ميلانو.')}</p><Link className="button button-light" href="/collection?brand=time-me">{t('Shop Time Me','تسوّق تايم مي')}<Icon name="arrow" size={18}/></Link></div></section>
}
export function EmptyBagDiscovery(){
 const {catalog,t}=useShop(),choices=shoppingShortcuts(catalog);
 return <section className="empty-bag-discovery" aria-labelledby="empty-discover-heading"><h3 id="empty-discover-heading">{t('Find your next signature.','اعثر على بصمتك القادمة.')}</h3><div>{choices.map(({key,label,href,row})=><Link key={key} href={href}><Image src={watchImage(catalog,row.watch,row.index)} alt="" width={180} height={180} unoptimized/><span>{t(label[0],label[1])}</span></Link>)}</div></section>
}
