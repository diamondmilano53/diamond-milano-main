import {createHash} from 'node:crypto';
export function memoryBucket(){
 const objects=new Map();
 return {objects,async get(key){const body=objects.get(key);if(body===undefined)return null;const etag=createHash('sha256').update(body).digest('hex');return {etag,httpEtag:'"'+etag+'"',json:async()=>JSON.parse(body)}},async put(key,body,options={}){const old=await this.get(key),condition=options.onlyIf;if(condition?.etagMatches&&old?.etag!==condition.etagMatches||condition?.etagDoesNotMatch==='*'&&old)return null;objects.set(key,body);return this.get(key)}};
}
