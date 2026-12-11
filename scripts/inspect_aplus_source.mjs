// CSS-only source inspection. This never edits or produces a product asset.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
const [n,id,sourceIndex,angle,x,y,scale='1',suffix='source-inspection']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/i.test(suffix))throw Error('Invalid inspection suffix.');
const p=JSON.parse(await readFile(resolve('output/a-plus-catalog/progress.json'),'utf8'));
const r=p.runs[Number(n)-1],v=r.variants.find(v=>v.id===id),s=v.sources[Number(sourceIndex)];
for(const z of [angle,x,y,scale])if(!Number.isFinite(Number(z)))throw Error('Numeric inspection transform required.');
const dir=join(r.output,'reviews');await mkdir(dir,{recursive:true});
const pagePath=join(dir,id+'-'+suffix+'.html');
await writeFile(pagePath,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#ddd;font:16px Arial}p{position:fixed;z-index:2;background:white;padding:12px;max-width:95%}img{position:absolute;left:700px;top:720px;max-width:none;transform-origin:0 0;transform:scale(${scale}) rotate(${angle}deg) translate(-${x}px,-${y}px)}</style><p>ANALYSIS ONLY · CSS rotated source viewer · original unchanged<br>${s.name}</p><img src="${pathToFileURL(s.path).href}">`);
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{const page=await browser.newPage({viewport:{width:1400,height:1400}});await page.goto(pathToFileURL(pagePath).href,{waitUntil:'load'});await page.screenshot({path:join(dir,id+'-'+suffix+'.png')});console.log(join(dir,id+'-'+suffix+'.png'));}finally{await browser.close();}
