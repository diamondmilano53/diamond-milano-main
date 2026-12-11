import {spawn} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url)),dev=process.argv.includes('--dev');
const children=new Set();let stopping=false;
function child(program,args,cwd=root,env=process.env){const processChild=spawn(program,args,{cwd,env,stdio:'inherit',windowsHide:true});children.add(processChild);processChild.once('exit',()=>children.delete(processChild));return processChild}
async function run(program,args,cwd=root){const command=child(program,args,cwd);const code=await new Promise((resolve,reject)=>{command.once('error',reject);command.once('exit',resolve)});if(code!==0)throw Error('Startup step failed. See the message above.')}
function stop(code=0){if(stopping)return;stopping=true;for(const command of children)command.kill();process.exitCode=code}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
try{
 if(!dev&&!existsSync(path.join(root,'web/.next/BUILD_ID')))throw Error('Build the Next.js site first with npm run build.');
 if(process.platform==='win32'&&existsSync(path.join(root,'var/retail-postgres/connection.json')))await run('python',['scripts/configure_reused_backend.py']);
 const require=createRequire(path.join(root,'api/package.json'));
 const envFile=path.join(root,'api/.env');if(!existsSync(envFile))throw Error('Configure api/.env first. See README.md.');
 const config=require('dotenv').parse(readFileSync(envFile));
 const apiOrigin='http://127.0.0.1:'+(config.PORT||4194);
 await run(process.execPath,['scripts/migrate.cjs'],path.join(root,'api'));
 await run(process.execPath,['scripts/import-diamond.cjs'],path.join(root,'api'));
 const api=child(process.execPath,['src/server.js'],path.join(root,'api'));
 let ready=false;
 for(let i=0;i<100&&api.exitCode===null;i++){try{ready=(await fetch(apiOrigin+'/api/health')).ok;if(ready)break}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
 if(!ready||api.exitCode!==null)throw Error('The retail backend could not start.');
 const web=child(process.execPath,['node_modules/next/dist/bin/next',dev?'dev':'start','--hostname','127.0.0.1','--port','4193'],path.join(root,'web'),{...process.env,RETAIL_API_ORIGIN:apiOrigin});
 for(const command of [api,web])command.once('exit',code=>{if(!stopping)stop(code||1)});
 console.log('Diamond Milano: http://127.0.0.1:4193/ · Owner dashboard: /admin');
}catch(error){console.error(error.message);stop(1)}
