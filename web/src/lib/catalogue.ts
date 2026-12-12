
export type Pair = [string, string];
export type Crop = [number, number, number];
import legacyLinks from '../data/legacy-finish-links.json';
import displayNames from '../data/watch-display-names.json';
import editorial from '../data/watch-editorial.json';
import revisions from '../data/copy-revisions.json';
import specificationFields from '../data/specification-fields.json';
export type SpecificationKey = keyof typeof specificationFields;
export type Specifications = Partial<Record<SpecificationKey, Pair>>;
export type Gender = 'men' | 'women' | 'unisex' | 'review';
export type Brand = 'diamond-milano' | 'time-me';
export const brandNames:Record<Brand,Pair>={'diamond-milano':['Diamond Milano','دايموند ميلانو'],'time-me':['Time Me','تايم مي']};
export const brandLabel=(variant:{brand?:Brand|null},arabic=false)=>variant.brand?brandNames[variant.brand][arabic?1:0]:'';
export type Variant = { sku: string; dial: Pair; gender?: Gender; alsoUnisex?: boolean; brand?: Brand | null; edition?: Pair; wristImage?: string; dialColour?: string; specifications?: Specifications; images: string[]; active?: boolean; price?: string | null; stock?: number | null; nativeId?: number; aplus?: { headline?: Pair; description?: Pair; dialImage?: string; braceletImage?: string; backImage?: string; bannerImage?: string; detailImage?: string; dialCrop?: Crop; braceletCrop?: Crop } };
export type Watch = { id: string; nativeId?: number; slug: string; sku: string; name: string; description: Pair; category: Gender; published?: boolean; stockStatus?: 'IN_STOCK'|'OUT_OF_STOCK'; variants: Variant[]; modelImage?: string; collection: string; styleCategories: string[]; featured?: boolean; isNew?: boolean; caseDescription?: Pair; bandDescription?: Pair; specs: { movement: 'Quartz' | 'Automatic' | 'Solar' | null; caseSizeMm: number | null; strapMaterial: string | null; bandStyle: string } };
export type Detail = { width: number; height: number; view?: string; cardImage?: string; caption?: Pair; dialCrop?: Crop; braceletCrop?: Crop };
export type HomeContent={heroImage?:string;bannerImage?:string;heroTitle?:Pair;heroAccent?:Pair;heroCopy?:Pair;storyCopy?:Pair};
export type Catalog = { settings?:{content?:HomeContent;analyticsEnabled?:boolean;phone:string;whatsapp:string;whatsappAlternates?:{number:string}[]}; products: Watch[]; images: Record<string, string>; details: Record<string, Detail> };
export const firstFinish = (watch: Watch) => Math.max(0,watch.variants.findIndex(variant => variant.active !== false));
export const productImageKey = (catalog:Catalog,watch:Watch,index=firstFinish(watch)) => watch.variants[index].images.find(id=>catalog.images[id])||watch.variants[index].images[0];
export const watchImage = (catalog: Catalog, watch: Watch, index = firstFinish(watch)) => catalog.images[productImageKey(catalog,watch,index)] || '/hero.jpg';
export const modelImage = (catalog: Catalog, watch: Watch) => catalog.images[watch.modelImage || 'model-'+watch.id] || watchImage(catalog,watch);
export const priceLabel = (variant: Variant, arabic = false) => variant.price == null ? arabic ? 'السعر عند الطلب' : 'Price on request' : 'KWD '+Number(variant.price).toFixed(3);
export type Finish = {watch: Watch; variant: Variant; index: number};
// Model categories were historically inferred. Only a finish assignment is evidence.
export const genderOf = (_watch: Watch, variant: Variant): Gender => variant.gender || 'review';
export const matchesAudience=(watch:Watch,variant:Variant,audience:string)=>genderOf(watch,variant)===audience||(audience==='unisex'&&variant.alsoUnisex===true);
export const finishKey = (watch: Watch, index: number) => watch.id + ':' + watch.variants[index].sku;
export const publicSlug=(watch:Watch)=>watch.id==='timeme'?'time-me-sport-watch':watch.slug;
export const finishHref = (watch: Watch, index: number, arabic = false) => (arabic ? '/ar/watches/' : '/watches/') + publicSlug(watch) + '?sku=' + encodeURIComponent(watch.variants[index].sku);
export function resolveFinish(watch: Watch, query: {sku?: string; variant?: string}) {
  if (query.sku!==undefined) return watch.variants.findIndex(v=>v.sku===query.sku&&v.active!==false);
  if (query.variant!==undefined) {
    if (!/^\d+$/.test(query.variant)) return -1;
    const original=legacyLinks[watch.id as keyof typeof legacyLinks]?.[Number(query.variant)];
    // Freeze historical links to their SKU, even after a seed file is reordered.
    if (original) return watch.variants.findIndex(v=>v.sku===original&&v.active!==false);
    return -1;
  }
  return firstFinish(watch);
}
type DisplayName = {name:string[]; legacyNames:string[]; editions?:Record<string,string[]>;searchAliases?:string[];editionSearchAliases?:Record<string,string[]>};
export function modelSearchNames(watch:Watch,variant?:Variant) {
  const entry=(displayNames as Record<string,DisplayName>)[watch.sku];
  return [watch.name,...(entry?.searchAliases||entry?.legacyNames||[]),...(entry?.editionSearchAliases?.[variant?.edition?.[0]||'']||[])];
}
export function productTitle(watch: Watch, variant: Variant, arabic=false) {
  const entry=(displayNames as Record<string,DisplayName>)[watch.sku];
  if(!entry||![...entry.legacyNames,...entry.name].includes(watch.name))return watch.name;
  return (entry.editions?.[variant.edition?.[0]||'']||entry.name)[Number(arabic)];
}
export function selectedFinishes(products: Watch[], keys: string[]): Finish[] {
  return keys.flatMap(key => {
    const separator=key.indexOf(':');
    const id=separator<0?key:key.slice(0,separator), sku=separator<0?undefined:key.slice(separator+1);
    const watch = products.find(p => p.id === id && p.published !== false);
    if (!watch) return [];
    const index = sku === undefined ? firstFinish(watch) : watch.variants.findIndex(v => v.sku === sku);
    const variant = watch.variants[index];
    return variant && variant.active !== false ? [{watch, variant, index}] : [];
  });
}
export function sameEdition(watch: Watch, a: Variant, b: Variant) {
  return genderOf(watch, a) === genderOf(watch, b) && a.edition?.[0] === b.edition?.[0];
}
export const collections = ['Everyday Icons','Sculptural Forms','After Hours'];
export const collectionNames: Record<string,Pair> = {'Everyday Icons':['Everyday Icons','أناقة كل يوم'],'Sculptural Forms':['Sculptural Forms','أشكال منحوتة'],'After Hours':['After Hours','بعد الغروب']};
const attributeArabic: Record<string,string> = {
  Bracelet:'سوار بوصلات', Strap:'حزام', Cuff:'سوار مفتوح', Quartz:'كوارتز', Automatic:'أوتوماتيكية', Solar:'شمسية',
  Classic:'كلاسيكية', Sport:'رياضية', Gold:'ذهبي', Heritage:'تراثية', Black:'أسود', Blue:'أزرق', Green:'أخضر',
  Pink:'وردي', Red:'أحمر', White:'أبيض', Ivory:'عاجي', Grey:'رمادي', Brown:'بني', Champagne:'شمبانيا',
  Purple:'بنفسجي', Silver:'فضي', Yellow:'أصفر', Other:'ألوان أخرى', bestsellers:'ساعات مختارة', gifts:'أفكار هدايا', new:'تصاميم مختارة', men:'رجال', women:'نساء', unisex:'للجنسين', review:'الفئة للتأكيد'
};
export const attributeLabel=(value:string,arabic=false)=>arabic?(attributeArabic[value]||value):((({bestsellers:'Featured watches',gifts:'Gift ideas',new:'Selected designs'}) as Record<string,string>)[value]||value);
export const specificationLabel=(key:SpecificationKey,arabic=false)=>specificationFields[key][Number(arabic)];
export const specificationValue=(variant:Variant,key:SpecificationKey,arabic=false)=>variant.specifications?.[key]?.[Number(arabic)]||'';
export const missingSpecifications=(variant:Variant)=>(Object.keys(specificationFields) as SpecificationKey[]).filter(key=>!specificationValue(variant,key));
export const specificationRows=(variant:Variant,arabic=false)=>(Object.keys(specificationFields) as SpecificationKey[]).flatMap(key=>{
  const value=specificationValue(variant,key,arabic);
  return value?[[specificationLabel(key,arabic),value]]:[];
});
const arabicNumbers=new Intl.NumberFormat('ar');
const arabicPlurals=new Intl.PluralRules('ar');
function countLabel(count:number,kind:'finish'|'model',arabic:boolean) {
  if(!arabic)return `${count} ${kind}${count===1?'':kind==='finish'?'es':'s'}`;
  const forms=kind==='finish'?{zero:'لا ألوان',one:'لون واحد',two:'لونان',few:'ألوان',many:'لوناً',other:'لون'}:{zero:'لا طرز',one:'طراز واحد',two:'طرازان',few:'طرز',many:'طرازاً',other:'طراز'};
  const plural=arabicPlurals.select(count);
  return ['zero','one','two'].includes(plural)?forms[plural]:arabicNumbers.format(count)+' '+forms[plural];
}
export const finishCount=(count:number,arabic=false)=>countLabel(count,'finish',arabic);
export const modelCount=(count:number,arabic=false)=>countLabel(count,'model',arabic);
type Editorial={overview:string[];story:string[];legacyOverview?:string[]};
export const modelStory=(watch:Watch,arabic=false)=>(editorial as Record<string,Editorial>)[watch.sku]?.story[Number(arabic)]||editorialText(watch.description,arabic);

// These editions share their case and band construction. Other models keep individual cards.
const familyModels=new Set(['timeme','juste','forma','rettangolo','sport-square','cushion-signature','teardrop-cuff','petite-roman','round-classic','oval-classic','colour-studio','roman-classic']);
export function groupFinishes(rows:Finish[]) {
  const groups=new Map<string,Finish[]>();
  for(const row of rows){
    const {watch,variant}=row;
    const separate=!familyModels.has(watch.id)||variant.sku.endsWith('-B')||watch.variants.some(v=>v.sku===variant.sku+'-B');
    const key=separate?variant.sku:JSON.stringify([watch.id,variant.brand,genderOf(watch,variant),variant.edition?.[0]]);
    const group=groups.get(key);
    if(group)group.push(row);else groups.set(key,[row]);
  }
  return [...groups.values()];
}
export function editorialText(pair:Pair, arabic=false) {
  const entry=(Object.values(editorial) as Editorial[]).find(row=>row.legacyOverview?.[0]===pair[0]);
  const revision=revisions.find(row=>row.before===pair[0]);
  return (entry?.overview||revision?.after||pair)[Number(arabic)];
}
export function subtotalLabel(items:{quantity:number; price?:string|null}[],arabic:boolean) {
  if(!items.length||items.some(item=>item.price==null))return arabic?'للتأكيد':'To confirm';
  const fils=items.reduce((total,item)=>total+Math.round(Number(item.price)*1000)*item.quantity,0);
  return 'KWD '+(fils/1000).toFixed(3);
}
