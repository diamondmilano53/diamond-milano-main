const {test}=require('node:test'),assert=require('node:assert/strict');
const {createCache}=require('../src/services/public-catalogue-cache');

test('concurrent shoppers share one load; expiry refreshes once',async()=>{
 let now=0,calls=0;const cache=createCache({now:()=>now,ttlMs:300000});
 const load=async()=>({generation:++calls});
 const results=await Promise.all(Array.from({length:100},()=>cache.get(load)));
 assert.equal(calls,1);assert.ok(results.every(value=>value.generation===1));
 now=299999;assert.equal((await cache.get(load)).generation,1);
 now=300000;assert.equal((await cache.get(load)).generation,2);
});
test('a write during a slow read cannot repopulate the cache with the old value',async()=>{
 const cache=createCache();let resolve;
 const old=cache.get(()=>new Promise(done=>{resolve=done}));await Promise.resolve();
 cache.invalidate();assert.equal(await cache.get(async()=> 'new'),'new');
 resolve('old');assert.equal(await old,'old');
 assert.equal(await cache.get(async()=>assert.fail('Unexpected read')),'new');
});
test('failed reads are not cached as data and back off before retrying',async()=>{
 let now=0,calls=0;const cache=createCache({now:()=>now});
 const error=Error('Database unavailable'),load=async()=>{calls++;throw error};
 await assert.rejects(cache.get(load),error);
 await assert.rejects(cache.get(load),error);assert.equal(calls,1);
 now=5000;assert.equal(await cache.get(async()=> 'recovered'),'recovered');
 cache.invalidate();assert.equal(await cache.get(async()=> 'updated'),'updated');
});
test('a busy 40-day simulation has at most 144 scheduled reloads per day',async()=>{
 let now=0,loads=0;const cache=createCache({now:()=>now});
 for(let day=0;day<40;day++)for(let minute=0;minute<1440;minute++){
  now=(day*1440+minute)*60000;
  await Promise.all(Array.from({length:10},()=>cache.get(async()=>++loads)));
 }
 assert.equal(loads,40*144);
 // Mutations and process restarts can cause additional refreshes in production.
});
