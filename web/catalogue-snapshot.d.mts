import type{Catalog}from './src/lib/catalogue';
export type SnapshotBucket={get:(key:string)=>Promise<{json:()=>Promise<unknown>;httpEtag?:string}|null>};
export const catalogueSnapshotKey:string;
export function publicProjection(value:unknown):Catalog;
export function readPublishedCatalogue(bucket?:SnapshotBucket):Promise<{catalogue:Catalog;revision:number;etag?:string}|null>;
export function publishedCatalogueResponse(request:Request,bucket?:SnapshotBucket):Promise<Response|null>;
export function publishCatalogueResponse(request:Request,env:unknown):Promise<Response>;
