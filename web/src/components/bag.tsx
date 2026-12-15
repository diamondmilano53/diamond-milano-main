'use client';
import {EmptyBagDiscovery} from './campaign-merchandising';
import Image from 'next/image';import Link from 'next/link';import {useShop} from './shop';import {Icon} from './icon';import {ProductCard} from './product-card';import {brandLabel,productTitle,finishKey,finishHref,selectedFinishes,priceLabel,watchImage,attributeLabel,collectionNames,subtotalLabel,specificationLabel,specificationValue,missingSpecifications,type SpecificationKey,type Finish} from '@/lib/catalogue';
type BagItemProps={line:{productId:string;variant:number;quantity:number};watch?:import('@/lib/catalogue').Watch};
export function BagItem({line,watch}:BagItemProps){
 const {catalog,cart,setCart,t,arabic}=useShop(),v=watch?.variants[line.variant],lang=Number(arabic);
 function remove(){setCart(cart.filter(item=>item.productId!==line.productId||item.variant!==line.variant))}
 function quantity(value:number){
  if(!Number.isInteger(value)||value<1||value>99)return;
  setCart(cart.map(item=>item.productId===line.productId&&item.variant===line.variant?{...item,quantity:value}:item));
 }
 if(!watch||!v)return <article className="bag-line"><p>{t('A saved watch is no longer available.','ساعة محفوظة لم تعد متاحة.')}</p><button className="icon-button remove-line" aria-label={t('Remove saved watch','أزل الساعة المحفوظة')} onClick={remove}><Icon name="trash" size={18}/></button></article>;
 const title=productTitle(watch,v,arabic),finish=v.dial[lang],link=finishHref(watch,line.variant,arabic);
 const lineTotal=subtotalLabel([{quantity:line.quantity,price:v.price}],arabic);
 return <article className="bag-line commerce-item" data-sku={v.sku}>
  <Link href={link} className="bag-photo"><Image src={catalog.details[v.images[0]]?.cardImage||watchImage(catalog,watch,line.variant)} alt={title+' · '+finish} fill sizes="(max-width:700px) 100px, 144px" unoptimized/></Link>
  <div className="bag-line-copy">
   {brandLabel(v,arabic)&&<p className="eyebrow">{brandLabel(v,arabic)}</p>}
   <Link href={link}><h2>{title}</h2></Link>
   <p className="bag-finish">{finish}</p>
   <p className="bag-sku"><bdi>{v.sku}</bdi></p>
   <p className="bag-unit-price">{t('Unit price','سعر القطعة')} <bdi>{priceLabel(v,arabic)}</bdi></p>
   {(v.active===false||watch.published===false)&&<p className="field-error">{t('This finish is no longer listed.','هذا اللون غير متاح حالياً.')}</p>}
   {(watch.stockStatus==='OUT_OF_STOCK'||v.stock!=null&&line.quantity>v.stock)&&<p className="field-error">{t('Please review the available quantity before continuing.','يرجى مراجعة الكمية المتاحة قبل المتابعة.')}</p>}
   <div className="bag-item-bottom">
    <label className="cart-quantity">{t('Quantity','الكمية')}<span className="cart-quantity-control">
     <button type="button" aria-label={t('Decrease quantity for ','تقليل كمية ')+title} disabled={line.quantity<=1} onClick={()=>quantity(line.quantity-1)}><Icon name="minus" size={14}/></button>
     <input type="number" min="1" max="99" step="1" inputMode="numeric" aria-label={t('Quantity for ','كمية ')+title} defaultValue={line.quantity} key={line.quantity} onBlur={event=>{const value=Number(event.target.value);if(!Number.isInteger(value)||value<1||value>99){event.target.value=String(line.quantity);return}quantity(value)}}/>
     <button type="button" aria-label={t('Increase quantity for ','زيادة كمية ')+title} disabled={line.quantity>=99} onClick={()=>quantity(line.quantity+1)}><Icon name="plus" size={14}/></button>
    </span></label>
    <div className="bag-line-total"><span>{t('Line total','مجموع القطعة')}</span><strong><bdi>{lineTotal}</bdi></strong></div>
   </div>
  </div>
  <button className="icon-button remove-line" aria-label={t('Remove ','أزل ')+title+' · '+finish} onClick={remove}><Icon name="trash" size={17}/></button>
 </article>;
}
export function Bag(){
 const {catalog,cart,t,arabic}=useShop();
 const lines=cart.map(line=>({line,watch:catalog.products.find(p=>p.id===line.productId)}));
 const valid=lines.every(({line,watch})=>{const finish=watch?.variants[line.variant];return watch?.published!==false&&watch?.stockStatus!=='OUT_OF_STOCK'&&finish&&finish.active!==false&&(finish.stock==null||finish.stock>=line.quantity)});
 const subtotal=subtotalLabel(lines.map(({line,watch})=>({quantity:line.quantity,price:watch?.variants[line.variant]?.price})),arabic);
 const priced=lines.every(({line,watch})=>watch?.variants[line.variant]?.price!=null);
 return <div className="container bag-page">
  <header className="page-heading"><h1>{t('Your Bag','حقيبتك')}</h1><p>{t('Selected finishes: ','الألوان المختارة: ')}{new Intl.NumberFormat(arabic?'ar':'en').format(cart.length)}</p></header>
  {!cart.length?<div className="empty-state"><Icon name="bag" size={34}/><h2>{t('Your bag is empty','حقيبتك فارغة')}</h2><p>{t('Explore watches and choose a finish for your bag.','استكشف الساعات واختر لوناً لإضافته إلى حقيبتك.')}</p><Link className="button" href="/collection">{t('Shop watches','تسوّق الساعات')}<Icon name="arrow" size={17}/></Link><EmptyBagDiscovery/></div>:
  <div className="bag-layout">
   <div className="bag-lines">{lines.map(({line,watch})=><BagItem key={line.productId+':'+line.variant} line={line} watch={watch}/>)}<Link href="/collection" className="text-link"><Icon name="arrow" size={17} style={{transform:arabic?'none':'rotate(180deg)'}}/>{t('Continue shopping','تابع التسوق')}</Link></div>
   <aside className="bag-summary">
    <p className="eyebrow">{t('Your selection','اختياراتك')}</p><h2>{t('Order summary','ملخص الطلب')}</h2>
    <dl><div><dt>{t('Items subtotal','مجموع القطع')}</dt><dd><bdi>{subtotal}</bdi></dd></div><div><dt>{t('Delivery across Kuwait','التوصيل داخل الكويت')}</dt><dd>{t('Free','مجاني')}</dd></div><div className="commerce-summary-total"><dt>{t('Estimated total','المجموع التقديري')}</dt><dd><bdi>{subtotal}</bdi></dd></div></dl>
    <p className="commerce-confirmation">{priced?t('Our team confirms availability, the final total and payment on WhatsApp.','يؤكّد فريقنا التوافر والمبلغ النهائي وطريقة الدفع عبر واتساب.'):t('A price is not yet listed for part of your selection. Our team will confirm the total on WhatsApp.','لم يُدرج سعر لبعض اختياراتك بعد. سيؤكّد فريقنا المبلغ عبر واتساب.')}</p>
    {valid?<Link href="/checkout" className="button wide">{t('Continue to checkout','تابع إلى إتمام الطلب')}<Icon name="arrow" size={17}/></Link>:<p className="field-error">{t('Review the availability and quantity of each finish before continuing.','راجع توافر كل لون وكميته قبل المتابعة.')}</p>}
    <p className="commerce-order-note">{t('Enter your delivery details, then send your saved request on WhatsApp to arrange your order.','أدخل بيانات التوصيل، ثم أرسل طلبك المحفوظ عبر واتساب لترتيب الشراء.')}</p>
    <div className="commerce-policy-links"><Link href="/delivery">{t('Delivery details','تفاصيل التوصيل')}</Link><Link href="/returns">{t('Returns & exchanges','الإرجاع والاستبدال')}</Link></div>
   </aside>
  </div>}
 </div>;
}
export function Wishlist(){const {catalog,wishlist,t}=useShop();const watches=selectedFinishes(catalog.products,wishlist);return <div className="container saved-page"><header className="page-heading"><p className="eyebrow">{t('THE ONES THAT CAUGHT YOUR EYE','ساعات لفتت انتباهك')}</p><h1>{t('Your wishlist.','مفضّلتك.')}</h1><p>{t('Keep a little inspiration for later.','احتفظ بقليل من الإلهام لوقت لاحق.')}</p></header>{watches.length?<div className="saved-grid">{watches.map(({watch,index,variant})=><ProductCard watch={watch} variantIndex={index} key={variant.sku}/>)}</div>:<div className="empty-state"><Icon name="heart" size={35}/><h2>{t('Something will catch your eye.','ستجد ما يلفت انتباهك.')}</h2><p>{t('Tap the heart on any watch to save it here.','اضغط على القلب بجانب أي ساعة لحفظها هنا.')}</p><Link href="/collection" className="button">{t('Explore watches','استكشف الساعات')}</Link></div>}</div>}
export function Comparison(){const {catalog,compare,toggleCompare,t,arabic,addCart}=useShop();const watches=selectedFinishes(catalog.products,compare);const fields:SpecificationKey[]=['movement','caseDimensions','caseMaterial','strapMaterial','crystal','waterResistance','functions','fit','packageContents','warranty'];const rows=[
{label:t('Selected finish','اللون المختار'),value:({variant}:Finish)=>variant.dial[Number(arabic)]},
{label:t('Price','السعر'),value:({variant}:Finish)=>priceLabel(variant,arabic)},
{label:t('Collection','المجموعة'),value:({watch:p}:Finish)=>collectionNames[p.collection]?.[Number(arabic)]||p.collection},
{label:t('Bracelet / strap style','شكل السوار / الحزام'),value:({watch:p}:Finish)=>attributeLabel(p.specs.bandStyle,arabic)},
...fields.filter(field=>watches.some(({variant})=>specificationValue(variant,field))).map(field=>({label:specificationLabel(field,arabic),value:({variant}:Finish)=>specificationValue(variant,field,arabic)||t('Not provided','غير مذكور')})),
{label:t('Available finishes','الألوان المتاحة'),value:({watch:p}:Finish)=>String(p.variants.filter(v=>v.active!==false).length)}
];return <div className="container compare-page"><header className="page-heading"><p className="eyebrow">{t('A LITTLE PERSPECTIVE','قليل من المنظور')}</p><h1>{t('Side by side.','جنباً إلى جنب.')}</h1><p>{t('Compare up to four watches. Find the details that matter to you.','قارن حتى أربع ساعات واختر التفاصيل التي تهمّك.')}</p></header>{!watches.length?<div className="empty-state"><Icon name="compare" size={35}/><h2>{t('Make room for your favourites.','مساحة لساعاتك المفضّلة.')}</h2><p>{t('Choose Compare on a watch to see it here.','اختر المقارنة بجانب الساعة لتراها هنا.')}</p><Link href="/collection" className="button">{t('Find a watch','ابحث عن ساعة')}</Link></div>:<><div className="compare-table-wrap"><table className="comparison-table"><caption className="sr-only">{t('Watch comparison','مقارنة الساعات')}</caption><thead><tr><th scope="col">{t('The details','التفاصيل')}</th>{watches.map(({watch:p,variant,index})=><th scope="col" key={variant.sku}><button className="icon-button compare-remove" aria-label={t('Remove from comparison: ','أزل من المقارنة: ')+productTitle(p,variant,arabic)} onClick={()=>toggleCompare(finishKey(p,index))}><Icon name="close" size={17}/></button><Link href={finishHref(p,index,arabic)}><Image src={watchImage(catalog,p,index)} alt={productTitle(p,variant,arabic)} width={270} height={280} unoptimized/><h2>{productTitle(p,variant,arabic)}</h2></Link></th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>{watches.map(item=><td key={item.variant.sku}>{row.value(item)}</td>)}</tr>)}<tr><th scope="row">{t('Your choice','اختيارك')}</th>{watches.map(({watch:p,variant,index})=><td key={variant.sku}><button className="button" disabled={variant.stock===0||p.stockStatus==='OUT_OF_STOCK'} onClick={()=>addCart(p.id,index)}>{t('Add to Bag','أضف للحقيبة')}</button><Link className="text-link" href={finishHref(p,index,arabic)}>{t('View details','اعرض التفاصيل')} ↗</Link></td>)}</tr></tbody></table></div>{watches.some(({variant})=>missingSpecifications(variant).length>0)&&<p className="small product-information-gap">{t('Some specifications are not yet listed. Please ask about movement, measurements, materials, fit and warranty before ordering.','بعض المواصفات غير مذكورة بعد. يرجى السؤال عن الحركة والأبعاد والخامات والمقاس والضمان قبل الطلب.')}</p>}{watches.length<4&&<Link className="text-link" href="/collection">{t('Add another watch to compare','أضف ساعة أخرى للمقارنة')}<Icon name="plus" size={17}/></Link>}</>}</div>}
