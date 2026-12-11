import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,rm,open} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import net from 'node:net';
const root=fileURLToPath(new URL('../',import.meta.url));
async function port(){const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const value=server.address().port;await new Promise(r=>server.close(r));return value}
export async function startNextTestServer(){
 const temporary=await mkdtemp(join(tmpdir(),'diamond-next-test-')),apiPort=await port(),webPort=await port();
 const base='http://127.0.0.1:'+webPort,api='http://127.0.0.1:'+apiPort,children=[];
 const log=await open(join(temporary,'servers.log'),'w');
 function start(args,cwd,env){const child=spawn(process.execPath,args,{cwd,env:{...process.env,...env},windowsHide:true,stdio:['ignore',log.fd,log.fd]});children.push(child);return child}
 async function ready(url,child){for(let i=0;i<900;i++){if(child.exitCode!==null)throw Error('Isolated preview exited. Log: '+temporary);try{const r=await fetch(url);if(r.ok)return}catch{}await new Promise(r=>setTimeout(r,200))}throw Error('Preview startup timed out: '+temporary)}
 async function stop(){for(const child of children.reverse()){if(child.exitCode!==null)continue;if(process.platform==='win32')spawnSync('taskkill',['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});else child.kill()}await log.close();if(resolve(temporary).startsWith(resolve(tmpdir())+sep+'diamond-next-test-'))await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
 try{
  const backend=start(['api/tests/preview-server.cjs'],root,{PORT:String(apiPort),ALLOWED_ORIGINS:base,STOREFRONT_DATA_DIR:join(temporary,'media')});
  await ready(api+'/api/health',backend);
  const frontend=start(['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port',String(webPort)],join(root,'web'),{NODE_ENV:'development',RETAIL_API_ORIGIN:api,NEXT_ISOLATED_TEST:'true'});
  await ready(base,frontend);
  return {base,api,stop};
 }catch(error){await stop();throw error}
}
