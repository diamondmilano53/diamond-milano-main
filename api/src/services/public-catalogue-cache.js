// Shared only by the two anonymous catalogue endpoints. Checkout, staff reads,
// customer records and orders must always use their existing database paths.
function createCache({now=Date.now,ttlMs=600000,retryMs=5000}={}) {
 let revision=0,entry=null,pending=null,failure=null;
 function invalidate(){revision++;entry=null;pending=null;failure=null;}
 async function get(load){
  const at=now();
  if(entry&&at<entry.expires)return entry.value;
  if(pending)return pending.promise;
  if(failure&&at<failure.retryAt)throw failure.error;
  const version=revision;
  const flight={promise:null};
  flight.promise=Promise.resolve().then(load).then(value=>{
   if(version===revision){entry={value,expires:now()+ttlMs};failure=null;}
   return value;
  },error=>{
   if(version===revision)failure={error,retryAt:now()+retryMs};
   throw error;
  }).finally(()=>{if(pending===flight)pending=null;});
  pending=flight;
  return flight.promise;
 }
 return {get,invalidate};
}
module.exports={...createCache(),createCache};
