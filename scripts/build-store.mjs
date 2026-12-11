import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const config=JSON.parse(readFileSync('web/wrangler.jsonc','utf8'));
const environment={...process.env,RETAIL_API_ORIGIN:process.env.RETAIL_API_ORIGIN||config.vars.RETAIL_API_ORIGIN};
const npm=process.env.npm_execpath;
if(!npm)throw Error('Run this build with npm run build.');

const commands=[['--prefix','web','run','build:cloudflare']];
if(process.env.CI||!existsSync('web/node_modules/next/package.json'))commands.unshift(['ci','--prefix','web','--include=dev']);
for(const args of commands){
 const result=spawnSync(process.execPath,[npm,...args],{stdio:'inherit',env:environment});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status||1);
}

// Workers Builds can deploy from the repository root using the same canonical config.
const rootConfig={
 ...config,
 $schema:'web/node_modules/wrangler/config-schema.json',
 main:'web/'+config.main,
 assets:{...config.assets,directory:'web/'+config.assets.directory},
};
writeFileSync('wrangler.jsonc',JSON.stringify(rootConfig,null,2)+'\n');
