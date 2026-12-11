
export type Pair = [string, string];
export type Crop = [number, number, number];
export type Gender = 'men' | 'women' | 'unisex';
export type Variant = { sku: string; dial: Pair; gender?: Gender; edition?: Pair; wristImage?: string; dialColour?: string; images: string[]; active?: boolean; price?: string | null; stock?: number | null; nativeId?: number; aplus?: { headline?: Pair; description?: Pair; dialImage?: string; braceletImage?: string; backImage?: string; bannerImage?: string; detailImage?: string; dialCrop?: Crop; braceletCrop?: Crop } };
export type Watch = { id: string; nativeId?: number; slug: string; sku: string; name: string; description: Pair; category: Gender; published?: boolean; variants: Variant[]; modelImage?: string; collection: string; styleCategories: string[]; featured?: boolean; isNew?: boolean; caseDescription?: Pair; bandDescription?: Pair; specs: { movement: 'Quartz' | 'Automatic' | 'Solar' | null; caseSizeMm: number | null; strapMaterial: string | null; bandStyle: string } };
export type Detail = { width: number; height: number; cardImage?: string; caption?: Pair; dialCrop?: Crop; braceletCrop?: Crop };
export type HomeContent={heroImage?:string;bannerImage?:string;heroTitle?:Pair;heroAccent?:Pair;heroCopy?:Pair;storyCopy?:Pair};
export type Catalog = { settings?:{content?:HomeContent;analyticsEnabled?:boolean;phone:string;whatsapp:string;whatsappAlternates?:{number:string}[]}; products: Watch[]; images: Record<string, string>; details: Record<string, Detail> };
export const firstFinish = (watch: Watch) => Math.max(0,watch.variants.findIndex(variant => variant.active !== false));
export const watchImage = (catalog: Catalog, watch: Watch, index = firstFinish(watch)) => catalog.images[watch.variants[index]?.images[0]] || '/hero.jpg';
export const modelImage = (catalog: Catalog, watch: Watch) => catalog.images[watch.modelImage || 'model-'+watch.id] || watchImage(catalog,watch);
export const priceLabel = (variant: Variant, arabic = false) => variant.price == null ? arabic ? 'السعر عند الطلب' : 'Price on request' : 'KWD '+Number(variant.price).toFixed(3);
export type Finish = {watch: Watch; variant: Variant; index: number};
export const genderOf = (watch: Watch, variant: Variant) => variant.gender || watch.category;
export const finishKey = (watch: Watch, index: number) => watch.id + ':' + watch.variants[index].sku;
export const finishHref = (watch: Watch, index: number) => '/watches/' + watch.slug + '?variant=' + index;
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
