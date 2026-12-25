import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const server=JSON.parse(await readFile(process.env.LOGIN_PREVIEW||'var/login-preview.json','utf8'));
assert.ok(server.testMode&&new URL(server.base).hostname==='127.0.0.1');
const original=process.env.LOGIN_EXPECT_OLD==='true',report={base:server.base,originalFailureReproduction:original,fictionalDataOnly:true,coldStart:'Simulated HTML startup response; production was not suspended.',checks:[]};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
await mkdir('output/playwright',{recursive:true});
try{
 for(const [locale,width]of original?[['en',390]]:[['en',1440],['en',390],['ar',1440],['ar',390]]){
  const ar=locale==='ar',context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];let attempts=0;
  await context.addInitScript(()=>{sessionStorage.setItem('dm.brand-reveal.v1','seen');localStorage.setItem('dm.theme.v1','dark')});
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url());if(!['127.0.0.1','localhost'].includes(url.hostname))return route.abort();
   if(url.pathname==='/api/storefront/auth/login'&&request.method()==='POST'){
    attempts++;
    if(attempts===1)return route.fulfill({status:503,contentType:'text/html',body:'<!doctype html><title>Service starting</title><p>Please wait while your service starts.</p>'});
    // Keep this multi-viewport client test within the unchanged ten-attempt limiter.
    if(attempts===2&&((locale==='en'&&width===390)||(locale==='ar'&&width===1440)))return route.fulfill({status:401,json:{error:'The username or password is incorrect.'}});
   }
   return route.continue();
  });
  await page.goto(server.base+'/account');await page.locator('#account-email').waitFor();
  if(ar){await page.locator('.site-header .language-button').click();await page.getByRole('heading',{name:'أهلاً بعودتك.'}).waitFor()}
  await page.locator('#account-email').fill('test-owner');await page.locator('#account-password').fill('Fictional-wrong-password!');
  const submit=page.locator('.account-entry-card form button[type=submit],.account-entry-card form .button.wide').first();await submit.click();
  const message=page.locator('#account-feedback');await message.filter({hasText:original?/Unexpected token/:ar?/غير متاح/:/temporarily unavailable/}).waitFor();assert.equal(attempts,1);assert.equal(await page.locator('#account-email').inputValue(),'test-owner');assert.equal(await submit.isEnabled(),true);
  if(original){report.checks.push({locale,width,reproducedMessage:await message.innerText(),postAttempts:attempts,passed:true});await context.close();continue}
  assert.ok(!(await message.innerText()).includes('Unexpected token'));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:'output/playwright/login-connection-'+locale+'-'+width+'.png'});
  await submit.click();await message.filter({hasText:ar?/كلمة المرور غير صحيحة/:/username or password is incorrect/}).waitFor();assert.equal(attempts,2);
  await page.locator('#account-password').fill('Owner-test-password-2026!');await submit.click();await page.waitForURL(url=>url.pathname==='/admin/evolix');await page.locator('[data-tab=orders]').first().waitFor();assert.equal(attempts,3);
  await context.close();
  const customer=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),customerPage=await customer.newPage();await customer.addInitScript(()=>sessionStorage.setItem('dm.brand-reveal.v1','seen'));
  await customer.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
  const email='login-'+locale+'-'+width+'-'+Date.now()+'@example.invalid',password='Customer-fixture-password!';
  const created=await customer.request.post(server.base+'/api/auth/register',{headers:{Origin:server.base},data:{name:'Synthetic login fixture',email,password}});assert.equal(created.status(),201);await customer.clearCookies();
  await customerPage.goto(server.base+'/account');await customerPage.locator('#account-email').waitFor();if(ar){await customerPage.locator('.site-header .language-button').click();await customerPage.getByRole('heading',{name:'أهلاً بعودتك.'}).waitFor()}
  await customerPage.locator('#account-email').fill(email);await customerPage.locator('#account-password').fill(password);await customerPage.locator('.account-entry-card form .button.wide').click();await customerPage.locator('.profile-form').waitFor();await customerPage.reload();await customerPage.locator('.profile-form').waitFor();
  assert.deepEqual(errors,[]);report.checks.push({locale,width,nonJsonFailure:true,noAutomaticPostReplay:true,retryPreservesFields:true,localizedWrongPassword:true,staffLogin:true,customerLoginAndReload:true,passed:true});await customer.close();
 }
 report.passed=true;
}finally{await browser.close();await writeFile(original?'var/login-original-reproduction.json':'var/login-browser-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
