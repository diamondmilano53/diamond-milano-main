# Private catalogue and shopper-flow review

This work is local on `fix/catalogue-shopper-flow`. No push, deployment, production database write, original Drive edit or A+ batch run was performed. The existing catalogue image bytes, SKU identities, variant order, price/stock values and inactive slots were preserved. The Time Me macro is a separate campaign asset requested during this review.

## Counts and evidence

- Baseline: 28 models, 172 active finishes; Men 53 and Women 119. Only 19 finishes had explicit audience assignments.
- Initial preview before the owner’s group review: 28 models, 172 active finishes; confirmed Men 7, Women 12, approved Unisex 0, audience REVIEW 153.
- Brand review: Diamond Milano 100, Time Me 16, brand REVIEW 56. The Time Me group contains the six client-confirmed DM-001 SKUs, five DM-022 SKUs and five DM-026 SKUs verified on the exact source dial/packaging photographs.
- Every active SKU matched a file in the live organized Drive by exact filename or original source ID within its model/subgroup. `config/catalogue-drive-evidence.json` records the read-only inventory. The audience and brand rosters record the per-SKU evidence and reason. Styling, store signage and generated images were excluded as brand proof. No authenticity or affiliation claim is made.
- DM-002-02 and DM-021-05 remain inactive. DM-009 Closed/Open-Work groups and all four navy lookalike SKUs remain distinct.

Run `npm run preview:catalogue` to start an isolated loopback storefront and a grouped evidence sheet. Current URLs are written to `var/catalogue-review/private-preview.json`. The preview uses temporary test data and the test accounts in `api/tests/preview-server.cjs`; it does not load production customers or orders.

The grouped sheet shows the exact source and accepted image next to each SKU, previous audience, verified audience or REVIEW, brand decision, source filename/ID and folder links. Its default view contains the 153 audience decisions; the Brand REVIEW checkbox narrows it to the 56 unclear brand assignments. The complete CSV is `output/catalogue-review/active-sku-audit.csv`; the exact unresolved brand list is `output/catalogue-review/brand-review-skus.json`.

## Shopper flow

Audience search uses whole words, English possessives and Arabic equivalents. Brand phrases are parsed separately. Search suggestions, result cards, counts and menus share the same finish filters. Conflicting selected audience/brand filters produce an explanation and a clear-filter action. REVIEW is browsable through All Watches and is separate from explicitly approved Unisex.

Finish links now use `?sku=`. `web/src/data/legacy-finish-links.json` freezes the original array-position links to their original SKU; its indices were compared with the deployed public catalogue and matched. Time Me uses the public alias `/watches/time-me-sport-watch`; old `/watches/gmt-master-ii` links still resolve the same finish. The confirmed JustDate editions now use the display names Datejust and Lady-Datejust, with distinct headings, metadata and breadcrumbs, and retain their own swatches and images.

The later visual refinement and proposed model names are described in [watch-model-names.md](watch-model-names.md) and [storefront-launch-content.md](storefront-launch-content.md). Product photographs are the default. Exact-finish wrist images are optional and labelled editorial. Cards distinguish design and finish counts. Brand is a separate finish field, available in the owner editor, storefront feed, cards, product metadata, bag, checkout and inquiry text. Unknown brands remain unlabelled publicly.

No prices were supplied or invented. The owner can enter each colour's price through Products → Edit product → Colour variant → Price in KWD → Save. Price filtering and sorting activate when the current selection contains priced finishes. Unpriced finishes have a prefilled Check price & availability link beside the chosen finish. The inquiry needs no address and sends nothing automatically. The separate bag/order/payment flow remains available.

The existing main hero is retained. The new Time Me panel uses live localized HTML copy and a separate source-referenced macro asset at `web/public/editorial/time-me-dm00102-macro-v2.webp`. The built-in image-generation tool was used. The final prompt and source-versus-result notes are in `output/catalogue-review/time-me-macro-prompt.txt` and `time-me-hero-review.json`. This draft is for private visual review.

The mobile dock now uses dark green, consistent SVG weight, a watch icon, 44px+ tap targets, active Home/Watches/Bag states, RTL ordering and safe-area spacing. The idle development badge is disabled.

## Stored-data repair

`api/scripts/review-catalogue-identity.cjs` prepares an explicit identity-only migration for existing stored data. Startup does not run it. Default mode is a transactionally rolled-back dry run. It fills missing per-SKU audience/brand fields, preserves explicit staff assignments and other presentation fields, and prepares the neutral Time Me name and verified native brand links. It never rewrites variant IDs/indices, images, prices, stock, descriptions or order history. A repair ledger supports rollback, with conflict checks for later manual identity edits.

For a separately prepared LOCAL database URL file:

```powershell
node api/scripts/review-catalogue-identity.cjs --database-url-file <local-url-file>
node api/scripts/review-catalogue-identity.cjs --database-url-file <local-url-file> --apply
node api/scripts/review-catalogue-identity.cjs --database-url-file <local-url-file> --rollback
```

The CLI refuses remote apply/rollback. Production changes require a separate reviewed migration step. The read-only deployed baseline is saved locally under `var/catalogue-review/live-baseline.json`.

## Verification

- `node tests/catalogue-rules.mjs`: independent approved SKU fixtures; audience words, conflicts, explicit Unisex, REVIEW, both inactive SKUs, brand search, exact SKU/colour/design search, price activation, all 172 unique SKU routes, frozen legacy identities, images and DM-009 distinctions.
- `npm --prefix api test`: 72 passed, including dry run, repeated apply, rollback, later manual edits and order-history preservation.
- Playwright catalogue matrix: every active SKU's actual server route, selected reference, image and share URL; desktop 1440px and mobile 390/320px, English and Arabic/RTL; search → card → swatch → inquiry.
- Existing Playwright shopping/admin regression: cart, wishlist, comparison, isolated checkout/account, owner edits, uploads, staff permissions and responsive/RTL pages passed.
- `node tests/catalogue-preview-smoke.mjs`: final macro/CTA, both brand controls/searches, all six client-confirmed DM-001 finishes plus the ten source-confirmed Time Me finishes, original main hero, old Time Me link, bag → checkout; zero order submissions.
- Mobile dock: five links, 44px+ targets, active route states, English/RTL and no overflow at 390/320px.
- Grouped review sheet: 172 total rows, 153 audience decisions, 56 brand decisions, exact-SKU search and both source/listing images verified.
- Next.js production build, TypeScript, ESLint and diff whitespace checks passed. Logs and screenshots are in `var/catalogue-review/` and `output/catalogue-review/`.

After the owner’s browser comments, the remaining data decisions are zero audience REVIEW rows and 56 brand REVIEW rows in the grouped sheet. They remain browsable without inferred classifications. The client still needs to provide Time Me's official model name and enter selling prices.

## Owner group confirmations

The owner assigned the marked groups through browser comments on 12 December 2026. The current primary counts are 82 Men, 90 Women and zero REVIEW, across 172 active finishes. Twenty of these assigned finishes are also approved for Unisex. See [the exact group and SKU decisions](owner-audience-assignments.md).

DM-009-01 and DM-009-04 are Women. The other 17 DM-009 finishes are Men and also Unisex. Palette is Women and also Unisex. The owner subsequently confirmed Alto and Vela as Men, and Ovale as Women. All 28 model groups now have audience assignments.
