import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const {store, review, testMode} = JSON.parse(await readFile('var/catalogue-review/private-preview.json', 'utf8'));
assert.ok(testMode && new URL(store).hostname === '127.0.0.1', 'Use the isolated local preview');
const output = 'output/playwright/motion';
await mkdir(output, {recursive: true});
const browser = await chromium.launch({executablePath: process.env.BROWSER_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report = [];

try {
  for (const width of [1440, 390]) for (const locale of ['en', 'ar']) {
    const context = await browser.newContext({viewport: {width, height: 850}, reducedMotion: 'no-preference', isMobile: width === 390, hasTouch: width === 390});
    await context.addInitScript(lang => localStorage.setItem('dm.shop.v2', JSON.stringify({locale: lang})), locale);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(store, {waitUntil: 'domcontentloaded'});
    await page.locator('.brand-reveal[open]').waitFor();
    assert.ok(await page.evaluate(() => document.querySelector('.brand-reveal').contains(document.activeElement)), 'Intro contains keyboard focus');
    if (locale === 'en') {
      await page.locator('.brand-reveal').evaluate(dialog => {for (const animation of dialog.getAnimations({subtree: true})) {animation.currentTime = 180; animation.pause();}});
      await page.screenshot({path: `${output}/logo-reveal-${width}.png`});
      await page.locator('.brand-reveal').evaluate(dialog => {for (const animation of dialog.getAnimations({subtree: true})) animation.play();});
    }
    if (locale === 'ar') await page.keyboard.press('Escape');
    else if (width === 390) await page.locator('.brand-reveal-skip').click();
    await page.locator('.brand-reveal').waitFor({state: 'hidden'});
    assert.equal(await page.evaluate(() => sessionStorage.getItem('dm.brand-reveal.v1')), 'seen');
    await page.waitForFunction(() => document.documentElement.dataset.scrollEngine === 'gsap');
    await page.waitForFunction(lang => document.documentElement.lang === lang, locale);

    await page.mouse.move(width - 25, 200);
    await page.mouse.wheel(0, 700);
    await page.waitForFunction(() => scrollY > 5);
    if(width>700)assert.ok(await page.evaluate(() => Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.getElementById('smooth-content')).transform).m42)<695), 'ScrollSmoother interpolates the content');
    await page.waitForFunction(() => Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.getElementById('smooth-content')).transform).m42 + scrollY) < 3);

    await page.reload({waitUntil: 'networkidle'});
    assert.equal(await page.locator('.brand-reveal[open]').count(), 0, 'Intro plays once per tab session');
    await page.goto(store + '/watches/time-me-sport-watch?sku=DM-001-02', {waitUntil: 'networkidle'});
    await page.locator('.product-main-photo').click();
    await page.locator('.photo-viewer[open]').waitFor();
    await page.locator('.viewer-scale').click();
    const frame = page.locator('.viewer-frame');
    await page.waitForFunction(() => document.querySelector('.viewer-frame').scrollTop > 0);
    const background = await page.evaluate(() => scrollY);
    const inner = await frame.evaluate(element => element.scrollTop);
    await frame.hover();
    await page.mouse.wheel(0, 150);
    await page.waitForFunction(before => document.querySelector('.viewer-frame').scrollTop > before + 5, inner);
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - background) < 2, 'Zoom scroll leaves background stationary');
    await page.keyboard.press('Escape');
    await page.locator('.photo-viewer').waitFor({state: 'hidden'});
    await page.waitForFunction(() => document.documentElement.dataset.scrollEngine === 'gsap');
    assert.ok(await page.locator('.product-main-photo').evaluate(element => element === document.activeElement), 'Zoom restores focus');

    await page.locator('.site-header .brand').click();
    await page.waitForURL(store + '/');
    await page.waitForFunction(() => scrollY < 2);
    assert.equal(await page.locator('.brand-reveal[open]').count(), 0, 'Client navigation does not replay intro');
    if (width === 390) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 190, y: 550}]});
      for (let y = 530; y >= 200; y -= 30) {
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 190, y}]});
        await page.waitForTimeout(20);
      }
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
      await page.waitForFunction(() => scrollY > 50);
      await cdp.detach();
    }
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.waitForFunction(() => !document.documentElement.dataset.scrollEngine);
    await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
    await page.mouse.move(width - 25, 200);
    await page.mouse.wheel(0, 300);
    await page.waitForFunction(() => scrollY > 20);
    assert.ok(!await page.locator('html').evaluate(element => element.dataset.scrollEngine === 'gsap'), 'Live reduced-motion preference disables smoothing');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    report.push({width, locale, opening: 'PASS', scroll: 'PASS', zoom: 'PASS', navigation: 'PASS', reducedMotion: 'PASS'});
    console.log(`PASS motion ${width}px ${locale}`);
    await context.close();
  }

  const reduced = await browser.newContext({reducedMotion: 'reduce'});
  const page = await reduced.newPage();
  await page.goto(store, {waitUntil: 'networkidle'});
  assert.equal(await page.locator('.brand-reveal[open]').count(), 0, 'Reduced-motion visitors bypass the intro');
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('.skip-link').evaluate(element => element === document.activeElement));
  await page.keyboard.press('Enter');
  await page.waitForURL(store + '/#main');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'main', 'Skip link moves keyboard focus into the page');
  await page.goto(review + '/?view=models&names=review', {waitUntil: 'networkidle'});
  assert.equal(await page.locator('.model-group:visible').count(), 0);
  assert.equal(await page.locator('#model-overview h1').innerText(), 'All model names approved');
  await reduced.close();
  await writeFile(output + '/checks.json', JSON.stringify(report, null, 2) + '\n');
  console.log('PASS: GSAP ScrollSmoother interpolation; logo auto-finish/skip/Escape/session behavior; native mobile touch; image zoom and scroll locks; client navigation; English/Arabic; reduced motion; all names approved.');
} finally {
  await browser.close();
}
