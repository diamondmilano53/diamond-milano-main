import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import net from 'node:net';
export async function startTestServer(){
 const temporary=await mkdtemp(join(tmpdir(),'diamond-milano-test-'));
 const socket=net.createServer();await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const child=spawn('python',['serve.py',String(port),'127.0.0.1'],{cwd:new URL('../',import.meta.url),env:{...process.env,DM_DATA_DIR:temporary},windowsHide:true,stdio:'ignore'});
 const base='http://127.0.0.1:'+port;
 for(let i=0;i<80;i++){try{const response=await fetch(base+'/api/catalogue');if(response.ok)return {base,temporary,async stop(){child.kill();await new Promise(resolve=>child.once('exit',resolve));if(resolvePath(temporary))await rm(temporary,{recursive:true,force:true})}}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
 child.kill();throw new Error('The isolated test server did not start.');
}
function resolvePath(target){return resolve(target).startsWith(resolve(tmpdir())+'\\diamond-milano-test-')||resolve(target).startsWith(resolve(tmpdir())+'/diamond-milano-test-')}
