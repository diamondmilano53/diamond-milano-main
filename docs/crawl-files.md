# Public crawl files and favicon

The public `sitemap.xml` and `llms.txt` routes read the authoritative public
catalogue at request time. Do not replace them with a manually maintained export.
The 15 December 2026 reconciliation found 390 sitemap entries: 344 exact-finish
pages (172 active SKUs in English and Arabic), 28 model journal pages, 7 collection
landings and 11 other public pages. Inactive finishes DM-002-02 and DM-021-05 are
excluded. Preserve the intentionally indexable `?sku=` URLs and reciprocal
language alternates. Unknown modification dates remain omitted.

`robots.txt` advertises the canonical sitemap and permits product imagery and
rendering assets. Admin, API and internal media routes are excluded from crawling.
Customer utility pages stay crawlable so their own `noindex` metadata can be read;
robots directives are not access controls. `llms.txt` describes the actual manual
WhatsApp order process and free Kuwait delivery without promising AI inclusion.
The existing three generators required no content or indexing-policy changes.

The crawl review found missing canonical metadata on the magazine index and model
journal pages. These now identify their own canonical public paths. Existing
product URLs, SKU metadata, prices and language alternates are unchanged.

The framework N favicon and wide wordmark favicon declaration are replaced by the
official five-path DM monogram from `web/public/brand.svg`, framed without changing
its geometry in the existing green on ivory. Stable public assets are
`/favicon-96.png` (96 × 96) and `/favicon.ico` (16/32/48/96 frames). Regenerate with
`node scripts/build-dm-favicon.cjs`; no new icon dependency is required. The store
wordmark and social cover are unchanged. Search engines control their cached icon.

Validation before release: production build, scoped ESLint, visual inspection at
96px and 16px, ICO frame inspection, and preview HTTP checks for the homepage,
magazine index/article and English/Arabic selected-finish pages. The icon assets
match the generated local bytes, all declarations use the stable square assets,
and DM-002-01 still selects its original finish at 10 KWD. Final live crawl and
icon reports are saved in `output/search-console-2026-12-15/` outside Git.

Only the sitemap URL belongs in Search Console's Sitemaps field. The site hosts
robots and llms files. No Search Console resubmission or account change is part of
this release.
