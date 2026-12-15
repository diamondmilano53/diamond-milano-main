const app=require('./app'),db=require('./db'),push=require('./services/order-push');
const server=app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>{console.log('ecommerce-backend ready on configured address');void push.kick();});
server.on('error',()=>{console.error('Server could not start');process.exitCode=1});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{push.stop();await db.pool.end();process.exit(0)}));
