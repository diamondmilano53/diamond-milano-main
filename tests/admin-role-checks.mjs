import assert from 'node:assert/strict';

export async function checkAdminRoles({page,visit,screenshot}){
 await visit('/admin');await page.locator('[data-tab=staff]').click();
 for(const [username,role] of [['browser-manager','CATALOG_MANAGER'],['browser-sales','ORDER_MANAGER'],['browser-created','ADMIN']]){
  await page.getByLabel('Account name',{exact:true}).fill(username);await page.getByLabel('Login username or email',{exact:true}).fill(username);await page.getByLabel('Access role',{exact:true}).selectOption(role);await page.getByLabel('Account password',{exact:true}).fill('Browser-staff-password!');await page.getByLabel('Your current password to confirm',{exact:true}).fill('Owner-test-password-2026!');
  await page.getByRole('button',{name:'Create account',exact:true}).click();await page.getByText((role==='ADMIN'?'Admin':'Staff')+' account created. Share the login privately.',{exact:true}).waitFor();
 }
 await screenshot('super-admin-staff');
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await screenshot('super-admin-staff-mobile');await page.setViewportSize({width:1440,height:1000});
 await page.locator('[data-tab=backup]').click();await page.getByLabel('Your current password for backup').fill('incorrect');await page.getByRole('button',{name:'Download database backup',exact:true}).click();await page.getByText('Your current password is incorrect.',{exact:true}).waitFor();await page.getByLabel('Your current password for backup').fill('');
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await screenshot('super-admin-backup-mobile');await page.setViewportSize({width:1440,height:1000});
 await page.locator('[data-tab=audit]').click();await page.locator('.audit-entry').first().waitFor();await screenshot('super-admin-activity');
 const expected={owner:['dashboard','orders','products','listing-count','categories','brands','customers','growth','discounts','content','banners','returns','markets','page-visits','analytics','images','online-store','integrations','translations','staff','settings','account'],manager:['products','listing-count','categories','brands','images','account'],sales:['orders','customers','returns','account']};
 expected.created=expected.owner;
 for(const role of ['owner','manager','sales','created']){
  await page.locator('#logout').click();await page.locator('#account-email').fill('browser-'+role);await page.locator('#account-password').fill('Browser-staff-password!');await page.locator('.account-entry-card form').getByRole('button',{name:'Sign in',exact:true}).click();await page.locator('#workspace').waitFor();
  await page.waitForURL(url=>url.pathname==='/admin/'+({owner:'diamond-milano',manager:'catalogue-staff',sales:'order-staff',created:'diamond-milano'}[role]));assert.deepEqual((await page.locator('[data-tab]:visible').evaluateAll(elements=>elements.map(el=>el.dataset.tab))).sort(),expected[role].sort());
  assert.ok((await page.locator('#admin-role').textContent()).toLowerCase().includes({owner:'diamond milano admin',manager:'catalogue staff',sales:'order staff',created:'diamond milano admin'}[role]));assert.equal(await page.locator('[data-tab=backup]:visible').count(),0);assert.equal((await page.request.get(new URL('/api/storefront/admin/export',page.url()).href)).status(),403);
  if(['owner','created'].includes(role)){await page.locator('[data-tab=staff]').click();assert.ok(!(await page.getByLabel('Access role',{exact:true}).locator('option').allTextContents()).includes('Diamond Milano Admin'))}
  await screenshot('admin-'+role);
 }
 console.log('PASS: Superadmin creates working admin/staff logins; owner roles cannot grant admin access or download backups; mobile forms and audit log work.');
}
