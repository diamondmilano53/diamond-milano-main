import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

// Read-only verification against the catalogue served by the same storefront.
const origin = new URL(process.argv[2] || 'http://127.0.0.1:54958').origin;
const request = async path => {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  return response;
};
const catalog = await (await request('/api/storefront/catalogue')).json();
const variants = catalog.products.filter(w => w.published !== false).flatMap(w => w.variants.filter(v => v.active !== false));
const bySku = new Map(variants.map(v => [v.sku, v]));
assert.equal(bySku.size, variants.length, 'Duplicate active SKU');
assert(bySku.size > 0, 'Empty catalogue');
const xml = await (await request('/sitemap.xml')).text();
const localChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(localChrome) ? localChrome : undefined) });
try {
  const context = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { DNT: '1' } });
  await context.route('**/*', route => route.request().resourceType() === 'document' ? route.continue() : route.abort());
  const reader = await context.newPage();
  const entries = await reader.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    if (doc.querySelector('parsererror')) throw Error('Invalid sitemap XML');
    return Array.from(doc.getElementsByTagName('url'), node => ({
      url: node.getElementsByTagName('loc')[0].textContent,
      languages: Object.fromEntries(Array.from(node.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link'), link => [link.getAttribute('hreflang'), link.getAttribute('href')])),
    }));
  }, xml);
  const entriesByUrl = new Map(entries.map(entry => [entry.url, entry]));
  assert.equal(entriesByUrl.size, entries.length, 'Duplicate sitemap URL');
  const arabic = entries.filter(entry => new URL(entry.url).pathname.startsWith('/ar/watches/'));
  const english = entries.filter(entry => new URL(entry.url).pathname.startsWith('/watches/'));
  for (const rows of [arabic, english]) {
    assert.deepEqual(rows.map(e => new URL(e.url).searchParams.get('sku')).sort(), [...bySku.keys()].sort());
  }
  let cursor = 0, checked = 0;
  const prices = new Map();
  async function verifyPages() {
    const page = await context.newPage();
    while (cursor < arabic.length) {
      const entry = arabic[cursor++];
      const u = new URL(entry.url), sku = u.searchParams.get('sku'), v = bySku.get(sku);
      const path = u.pathname + u.search;
      const en = new URL(entry.languages['en-KW']);
      assert.equal(en.pathname + en.search, path.slice(3), sku);
      assert.equal(entry.languages['ar-KW'], entry.url, sku);
      assert.deepEqual(entriesByUrl.get(en.href)?.languages, entry.languages, sku);
      const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
      assert.equal(response.status(), 200, path);
      const actual = await page.evaluate(() => ({
        locale: document.documentElement.lang, direction: document.documentElement.dir,
        sku: document.querySelector('.product-page')?.dataset.selectedSku,
        finish: document.querySelector('.finish-heading strong')?.textContent,
        price: document.querySelector('.product-price bdi')?.textContent,
        photo: document.querySelector('.product-main-photo img')?.getAttribute('src'),
        canonical: document.querySelector('link[rel=canonical]')?.href,
        english: document.querySelector('link[hreflang="en-KW"]')?.href,
        arabic: document.querySelector('link[hreflang="ar-KW"]')?.href,
        share: document.querySelector('.finish-share')?.getAttribute('href'),
        offer: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
      }));
      assert.deepEqual([actual.locale, actual.direction, actual.sku, actual.finish], ['ar', 'rtl', sku, v.dial[1]], path);
      assert.equal(actual.photo, v.images.map(id => catalog.images[id]).find(Boolean), path);
      assert.deepEqual([actual.canonical, actual.arabic, actual.english, actual.share], [entry.url, entry.url, en.href, path], path);
      assert.deepEqual([actual.offer.sku, actual.offer.url], [sku, entry.url], path);
      if (v.price == null) {
        assert.equal(actual.price, 'السعر عند الطلب', path);
        assert.equal(actual.offer.offers, undefined, path);
      } else {
        const price = Number(v.price).toFixed(3);
        assert.equal(actual.price, 'KWD ' + price, path);
        assert.deepEqual([actual.offer.offers.price, actual.offer.offers.priceCurrency], [price, 'KWD'], path);
      }
      prices.set(v.price, (prices.get(v.price) || 0) + 1);
      if (++checked % 40 === 0) console.log('Verified', checked, 'of', arabic.length);
    }
  }
  await Promise.all([verifyPages(), verifyPages()]);
  console.log('Verified', checked, 'Arabic product pages on', origin, Object.fromEntries(prices));
} finally { await browser.close(); }
