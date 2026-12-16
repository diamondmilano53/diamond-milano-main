# SAGE homepage follow-up — 16 December 2026

The owner supplied the 07:18 UTC SAGE full and recommendations reports. They are
third-party observations, not instructions to add every suggested feature.
The reported overall score is 65/100. Entity & Authority is **30/100**, not 390.
The earlier **390** figure was Search Console's discovered sitemap URL count.
Before this follow-up, the catalogue-driven sitemap already contained 403 URLs.
This release adds one actual Arabic homepage, so the snapshot contains 404 URLs:
346 exact-finish pages, 29 model journals, ten bilingual guide pages and 19 other
public/curated collection pages. This is a URL count, not an authority rating or
a guarantee that Google has indexed every page.

## Evidence-backed improvements

- A real `/ar` homepage renders Arabic on the server with RTL, a self-canonical,
  Arabic metadata and reciprocal en-KW/ar-KW/x-default links. `/` remains English.
  The language switch, logo/home links, bottom navigation, hero header surface,
  support-widget visibility and cookie-banner mount recognize both home routes.
  Arabic article breadcrumbs return to the Arabic homepage. The new public
  path is added to the existing strict analytics path allowlist; consent,
  privacy flags, query stripping and staff exclusions remain unchanged.
- The visible hero heading now identifies watches in Kuwait, with a concise
  shopping description and a readable introductory paragraph below the hero.
  Existing admin content overrides still take precedence. No keyword targets
  override genuine model names, finish names, brand labels or photo alt text.
- Six bilingual shopping questions explain the physical store, exact finish,
  JustDate naming, free Kuwait delivery, current price range and manual payment.
  The price range is calculated only from published, active, priced finishes
  with positive stock. SKU and KWD have short semantic definition-list entries.
- All homepage headings have stable, unique fragment IDs. Shared product-card
  contexts use separate ID prefixes. Product-copy and care links have explicit
  descriptive accessible names. Search and newsletter forms have names.
- The closed search dialog contains no results, empty-state message or form.
  Opening it mounts the real search content, focuses its input, and preserves
  refresh/loading/error handling; Escape/close clears it and cancels loading.
- The Store and WebSite entities gain factual descriptions, KWD currency,
  Kuwait service area and the actual collection search URL template. The
  homepage WebPage now has a description and matching language. Unknown
  opening hours and original homepage publication dates remain omitted.
- The exact Time Me logo is converted losslessly from 78,069-byte PNG to
  54,928-byte WebP (about 30% smaller), retaining pixels, dimensions and alpha.
  Current storefront references use WebP. The original remains for historic
  links. The sharp, scalable official SVG Diamond Milano logo is retained.
- Sitemap and llms include the Arabic home route. Product/SKU URLs, canonicals,
  prices, stock, photographs, ordering, backend and robots policy are retained.

## Findings that should not be gamed

The real live homepage contained over 1,200 visible main-content words. SAGE's
keyword calculation uses a 66-word sample dominated by one product family;
that does not establish 10.61% whole-page keyword stuffing. The live page has
multiple useful model names and intentional product repetitions in separate
shopping sections. They are not replaced with invented search keywords.

Store is already a subtype of LocalBusiness, as shown by Schema.org:
https://schema.org/Store . Duplicating the business just to satisfy an exact-type
detector would add no new fact. Opening hours still require business confirmation.

Google's FAQ rich-result documentation was removed after the feature stopped
appearing in May 2026. Its speakable feature describes topical news and US-English
Google Home use, not a Kuwait bilingual watch shop. No news-only speakable markup,
misleading homepage Article/byline/date, made-up HowTo entity or agent checkout
integration is added for a score. The actual guide articles retain real store
authorship, publication dates, BlogPosting data and visible Q&A.

Sources checked on 16 December 2026:
https://developers.google.com/search/updates
https://developers.google.com/search/docs/appearance/structured-data/speakable
https://developers.google.com/search/docs/fundamentals/ai-optimization-guide

The SAGE modern-image result also checks file names. Sample extensionless
`/media/24`, `/media/158` and `/media/aplus-r03-v02` return `image/webp`; changing
their public URLs merely to display an extension would break useful bindings.
The remaining eagerly loaded logo/poster serves the initial viewport; forcing
all images to lazy load would worsen that experience. The reported first script
is a nomodule fallback for older browsers; other executable framework scripts
already use async, while module scripts defer inherently. They are not rewritten.

The homepage is a shop, not a dated personal article. Real-world credibility
requires accurate business records, genuine customer reviews, useful first-hand
photography and independent mentions; fake authors, backlinks or statistics are
not a substitute. These audits are not Google ranking or AI citation guarantees.

## Validation and remaining limits

Acceptance reports/screenshots are generated under
`output/playwright/home-search-refinements/`. Checks cover both home routes,
server language and canonicals, heading IDs, structured data, real WebP MIME,
EN/AR desktop and narrow mobile, light/dark, keyboard search and language
navigation, retained GSAP scrolling and product-to-bag regression. Tests block
order creation, WhatsApp sends and Google collection requests.

The prior Cloudflare 1102 failure during a sustained full-site crawl is not
claimed resolved by these content improvements. Bounded live checks must be
reported separately from sustained crawl capacity. No paid plan is changed.
No Search Console account or sitemap submission is changed, and a new SAGE
score has not been measured by its extension.
