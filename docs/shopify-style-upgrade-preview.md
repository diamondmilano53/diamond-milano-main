# Diamond Milano storefront upgrade preview

14 December 2026. Existing Next/React storefront retained. New storefront changes are private at http://127.0.0.1:54958/watches/justdate?sku=DM-002-01. This preview uses a read-only public catalogue snapshot; automated order and social handoffs are intercepted. It does not write real orders.

## Added and repaired

- Product-image sharing uses the owner's exact supplied arrow icon with small **Share / مشاركة** text, a transparent background and no border. Its touch target remains 44px high. Position mirrors in RTL. A contrast edge around the glyph/text helps it remain readable over photography.
- Supported browsers can open native sharing. Otherwise an accessible menu offers WhatsApp, Facebook, X, email and Copy Link. Copy is inside the menu, with translated confirmation/error feedback. Escape, outside interaction and action selection dismiss it; keyboard navigation works. Cancelling native sharing does not open another interface.
- Shares derive their localized public URL from the currently selected exact SKU, including during finish changes. They never use the preview host. Zoom, swipe, thumbnails and wishlist controls remain independent.
- Recently viewed watches retain up to 12 exact SKU selections and show the previous four finishes using current catalogue names, photographs and prices. The current, missing and inactive finishes are excluded. Translated history clearing, cross-tab updates and memory fallback for blocked storage are included.
- Availability filtering combines with existing gender, brand, colour, collection and price filters. Confirmed zero quantity or model-level unavailable status wins over a positive finish quantity. Unknown inventory is not labelled in stock. Default browsing still contains all 172 active finishes.
- Model-level unavailable status now blocks adding from comparison and product actions, bag checkout and the checkout form. Server-side stock and price validation remains authoritative.
- Removed the large product-page WhatsApp availability explanation panel. A compact, translated stock status appears with the price instead.
- Delivery confirmation is now the deduction point for new WhatsApp orders; recording payment alone does not reduce stock. The admin labels the internal `fulfilled` status **Delivered** and explains when to use it. Repeated confirmations and already-reserved legacy orders are not deducted a second time. A shortage rolls back the whole delivery transition. Alternate generic admin transitions cannot bypass the manual controls, and generic checkout is unavailable while the store uses the WhatsApp provider; other configured providers retain their existing behavior.
- The owner confirmed **100 per colour/SKU**: the private catalogue preview now has 100 units for each of the 172 active finishes, or **17,200 units** across 28 models. The live database has not been initialized. Inactive records are not relisted.
- The exact-SKU one-time initializer defaults to dry run, reconciles the complete approved roster and records a fingerprinted marker on explicit application. It is never run at startup. After a delivery reduces 100 to 98, another initializer run or catalogue redeploy preserves 98. Missing, duplicate, changed-status, unexpected or mismatched model/SKU records abort the transaction. This initialization must be applied only after the delivery-timing release is live.
- A finish URL update no longer remounts the same model and resets a quantity entered immediately after choosing an edition. Direct links and browser navigation still select the incoming SKU and reset a genuinely different finish appropriately.
- Twitter large-image cards reuse server-rendered, exact-finish Open Graph metadata. Canonicals, bilingual alternates, structured data, sitemap and existing URLs remain intact.
- Optional page counting now accepts valid gallery, Kuwait guide and Arabic product paths while still rejecting query strings and private/admin paths.
- Prepared an optional consent-gated GA4 adapter with exact-SKU KWD funnel and share events. It is disabled without business configuration and the explicit readiness flag. Meta, paid conversions and recovery messaging remain integration gaps; see [commerce integration readiness](commerce-integration-readiness.md).

## Existing features checked

Search autocomplete with thumbnails/prices, model and finish browsing, brand/gender/colour/price filters and sorting, exact variant galleries and zoom, persisted wishlist/comparison/bag, quantity adjustment, related watches, saved customer addresses, account order history and WhatsApp ordering were reused.

The order API reloads canonical prices and stock, preserves exact SKU/image/product-link/customer snapshots, and deduplicates retries using the existing request key. Owner-confirmed payment and protected invoice printing remain in the existing backend. No checkout replacement or pretend payment interface was introduced.

## Validation

- Independent catalogue, launch-price and grouping checks preserve 172 active finishes, 28 models, SKU identities, legacy links, inactive SKUs and all four launch-price bands.
- New availability, recently viewed and commerce-event unit checks cover unknown/inactive records, canonical prices, storage failures, explicit consent, privacy signals, sanitized attribution and rejection of purchase events.
- Gallery tests cover desktop/mobile, English/Arabic, light/dark, native sharing success/cancellation/error, fallback actions, copy success/failure, keyboard navigation, swipe and zoom. Social destinations and native sharing are stubbed: tests do not send or publish anything.
- Server-rendered exact-finish metadata was checked for English JustDate DM-002-01, Arabic DM-002-04-B and Tonneau Sport DM-009-07-B. Invalid and inactive SKU links return 404.
- English and Arabic mobile checkout tests exercise the JustDate edition change, quantity two, KWD 24.000 subtotal, address suggestions, validation, rapid double tapping, a controlled 503 retry and exactly one unsent WhatsApp handoff to +965 6779 5741. The draft includes the exact SKU, finish, photo, link, quantity and unit price. No real order is saved.
- Eight additional price cases pass across English desktop and Arabic mobile: exact collection/PDP/bag prices of 10, 11, 12 and 13 KWD, quantity two per finish and a 92 KWD total, persisted wishlist/comparison/bag and checkout summaries. Model-level unavailable fixtures block product, bag, checkout and comparison actions in both languages. Known/unknown stock filter semantics, fast edition quantity changes and browser back/forward selection pass with no page errors or real POST requests.
- All **42 isolated backend tests pass**, including the new lifecycle `100 → saved request 100 → paid 100 → delivered 98` for quantity two, repeated delivery staying at 98, multi-finish shortage rollback, legacy allocations, invoice photo/SKU/price, protected controls and generic payment-provider behavior. Evolix recovery has a separate same-account verification described below.
- Eight additional inventory-initializer tests pass: default dry run, all 172 exact active SKUs at 100, unchanged prices/IDs/inactive records, reconciliation failure rollback, marker rollback/conflicts, and delivery/import/replay preserving 98 with no duplicate audit. Preview quantities and launch-price bands are reconciled in `output/inventory-baseline/preview-reconciliation.json`.

The optimized Next production build, TypeScript and scoped ESLint checks pass. Chrome coverage includes desktop/mobile EN/AR and light/dark. The production build also passes WebKit 27.2 checks at 1440px English light and 390px Arabic dark: transparent icon/text, no border/shadow, 44px target, loaded exact photo, copy URL, fallback menu, Escape, correct price and no overflow/page errors. This is automated WebKit engine coverage; it is not a physical iPhone Safari session.

Detailed browser artifacts are under `output/playwright/shopify-upgrade` and `web/output/playwright`. The latest screenshots, with the transparent Share control and the explanation panel removed, are `output/playwright/shopify-upgrade/final-en-desktop.png` and `final-ar-mobile-dark.png`; the corresponding control crops are `final-share-en.png` and `final-share-ar.png`. Older screenshots in `web/output/playwright` precede the final removal of the filled button background.

## Missing business inputs and integrations

The read-only catalogue snapshot contains 172 active finishes and no verified values across the ten core specification fields: 1,720 values remain unresolved. Fifty-six finishes still have no verified brand assignment. Do not infer movement, dimensions, material, crystal, water resistance, working functions, fit, package contents or warranty from dial markings, model names or other brands' specifications. See [SKU fact checklist](refinement-facts-by-sku.csv), [owner checklist](refinement-owner-checklist.md) and [photo review](catalogue-primary-photo-review.csv).

Exact-finish verified side, caseback, fastening and wrist views still require business review or a real shoot where absent. Crops and generated artwork do not establish an extra verified viewing angle or product specification. Brand rows awaiting evidence remain unresolved.

Online merchant payments, coupons within WhatsApp checkout, gift wrapping/fulfilment, courier tracking, guest status tokens, customer return-request UI, a written returns/warranty policy, genuine review collection, back-in-stock delivery, newsletter sending/unsubscribe and abandoned-cart recovery need operational configuration. Existing generic API capabilities are not advertised as working public features. The marketing adapter has no supplied tracking ID and does not fire a purchase conversion when a WhatsApp request is saved or opened.

## Files changed

| Area | Files |
| --- | --- |
| Sharing | `web/src/components/product-share.tsx`, `product-share.css`, `icon.tsx`, `web/public/icons/product-share.png` |
| Product page, metadata and errors | `web/src/components/watch-detail.tsx`, `product-refinement.css`, `localized-watch-page.tsx`, `web/src/app/not-found.tsx`, `error.tsx` |
| Recent history | `web/src/components/recently-viewed.tsx`, `recently-viewed.css`, `web/src/lib/recently-viewed.ts` |
| Stock and discovery | `web/src/lib/filters.ts`, `web/src/components/collection.tsx`, `shop.tsx`, `bag.tsx`, `checkout.tsx` |
| Optional analytics | `web/src/app/layout.tsx`, `web/src/components/commerce-analytics.tsx`, `commerce-analytics.css`, `web/src/lib/commerce-events.ts` |
| Page counts | `api/src/routes/storefront.js`, `api/tests/storefront-control.test.cjs` |
| Order stock lifecycle | `api/src/services/whatsapp-orders.js`, `order-service.js`, `api/src/routes/checkout.js`, `api/tests/storefront.test.cjs`, `whatsapp-model-stock.test.cjs`, `whatsapp-delivery-stock.test.cjs` |
| Admin delivery labels | `admin/admin.js`, `admin/control.js` |
| Focused tests | `tests/availability-filter.mjs`, `tests/recently-viewed.mjs`, `tests/commerce-events.mjs` |

## Evolix sign-in recovery

The separately approved recovery is live: **evolixstudio@gmail.com** signs into the same existing Super Admin account. It has a new website password, with old sessions revoked. Desktop, mobile, dashboard access and reload authentication were verified. The Diamond Milano owner login and other administrator records were preserved. Provisioning compatibility was deployed first so future releases preserve the recovered identity. Credentials are stored only in the private `var/evolix-admin-access.txt` note, outside Git; this report contains no password.
