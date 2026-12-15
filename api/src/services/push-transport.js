// Dynamic import keeps the CommonJS backend compatible with early Node 22 too.
module.exports={send:async(subscription,payload,options)=>(await import('web-push')).sendNotification(subscription,payload,options)};
