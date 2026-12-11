import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
const number=Number(process.argv[2]),variant=process.argv[3];
if(!Number.isInteger(number)||number<1||number>30||!/^(?:v\d{2}[a-z]?|banner|detail|all)$/.test(variant))throw Error('Use run number and variant ID, banner, detail, or all.');
const progress=JSON.parse(await readFile(resolve('output/a-plus-catalog/progress.json'),'utf8')),run=progress.runs[number-1],directory=join(run.output,'reviews');
const reviewIds=variant==='all'?[...run.variants.map(v=>v.id),...Object.keys(run.assets??{}).filter(k=>['banner','detail'].includes(k))]:[variant];
await mkdir(directory,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:1800,height:1500},deviceScaleFactor:1});
 for(const id of reviewIds){
 await page.goto(pathToFileURL(join(directory,id+'.html')).href,{waitUntil:'load'});
 await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.onload=resolve;image.onerror=resolve}))));
 const broken=await page.locator('img').evaluateAll(images=>images.filter(image=>!image.naturalWidth).length);if(broken)throw Error('Review contains missing images.');
 await page.screenshot({path:join(directory,id+'-source-versus-result.png'),fullPage:true});
 console.log(join(directory,id+'-source-versus-result.png'));
 }
}finally{await browser.close()}
