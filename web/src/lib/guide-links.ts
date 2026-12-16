import type {Pair} from './catalogue';
export type GuideSummary={slug:string;title:Pair;description:Pair};
export const guideHref=(slug:string,arabic=false)=>(arabic?'/ar':'')+'/magazine/guides/'+slug;
