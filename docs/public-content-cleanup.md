# Public content cleanup · 12 December 2026

This pass uses the supplied `Diamond_Milano_Public_Launch_Content_Audit.md` and `Diamond_Milano_Product_Gaps.csv`. Their default-finish observations are a starting point; the completion lists cover all 172 active SKUs in the current private Next.js storefront. Prices and the custom domain are separate planned work.

## Copy changes

- Cleaned the seeded product descriptions and API responses, including the Datejust introduction, the closed-dial tonneau description and the geometric/four-accent Jewel Round distinction. Known old seed text is revised without overwriting a custom owner description.
- Added a separate, model-specific magazine paragraph in English and Arabic for each of the 28 groups, plus model-specific journal metadata. These describe design and styling; they do not import the original luxury brand's technical specifications.
- Product details now distinguish a bracelet/strap **style** from its material. Missing technical information is stated for the selected finish, with a WhatsApp assistance link containing that exact SKU. Comparison tables do not publish unverified technical values.
- Updated Our Story and Terms wording, made warranty questions explicit without promising coverage, and identified both WhatsApp routes by their actual numbers. Their business roles, support hours and a physical address remain unconfirmed.
- Removed unresolved technical values from filter choices. A technical filter uses verified facts on the individual SKU, so different sizes or constructions cannot inherit another finish's movement or material. The public audience selector does not offer an internal REVIEW category.
- Corrected English finish/model counts and Arabic singular, dual and plural forms. Generic bracelet/strap values and technical field labels have Arabic wording.
- Gallery controls describe product images and studio images. Detail crops are labelled as crops. Existing studio interpretations and on-wrist styling illustrations retain accuracy disclosures.

“Selected finish” and the removal of the footer replay/management links were already implemented in the private branch before this audit pass; this pass checks that they stay correct. The management routes and access controls remain available separately.

## Copy surfaces are separate

The current branch initially contained two exact `Studio view` uses: a visible card caption and an accessible gallery control label. These are now clearer studio-interpretation/image labels. This differs from the supplied audit's observation of the older published pages. No assumption was made that its exact-label search applied to all repository versions.

The exact label `Illustrative image` was not found in active storefront copy. Necessary styling-illustration disclosures remain. `Colour Studio` is an approved product name, not a placeholder. Working filenames such as `hero-studio-v2.webp`, product image paths, model names, SKUs and legacy links have not been renamed.

`output/content-cleanup/copy-surfaces.json` inventories approved public names and asset filenames separately from browser-visible text, image alt text and accessible control labels. The browser validation report records those three rendered surfaces independently. Historical replacement keys and unresolved-input guards can still contain the searched wording internally. The retired `src/` static build was searched separately; it is not used by the current Next.js deployment.

## Product facts still required

No verified technical supplier records were present in the supplied audits, current catalogue, source/photo evidence records or linked Drive photo/copy indexes. Those indexes identify images and crops, not specifications. In particular, the old DM-026 Quartz value was automatically seeded by model ID and is not verified by a dial marking. That assumption has been removed.

All 172 finishes therefore retain ten unresolved core fields: movement, actual case dimensions, case material, strap/bracelet material, crystal/glass, water resistance, working functions, fit/adjustment, included contents and warranty. The checklist contains **1,720 field slots**, not 1,720 newly discovered distinct physical differences.

Each SKU is its own configuration until the supplier explicitly confirms shared construction. This keeps Datejust/Lady-Datejust, the separate tonneau case patterns (including the navy versions), and the additional `-B` designs independent. A repeated model title or colour does not merge configurations.

Files for the business/supplier:

- `output/content-cleanup/missing-facts-by-variant.csv` — 172-row overview.
- `output/content-cleanup/supplier-fact-checklist.csv` — 1,720 field rows, with spaces for English/Arabic values, units, source/page and verification date. The old unverified Quartz text is retained only as an internal note.
- `config/catalogue-specifications.json` — private verification records and policy. Only explicit VERIFIED or NOT_APPLICABLE records with a source, date and bilingual value are eligible for publication. Do not copy specifications from Rolex, Cartier, Patek Philippe or another original collection.

Public technical facts are supplied from that verification record on the exact SKU. Saving an unverified legacy model-level specification alone does not publish it. This intentionally keeps unsupported specifications out of the store while the business supplies records; prices and stock continue through their existing admin bindings.

Additional business input remains necessary for warranty provider/term/scope/exclusions/claims; returns eligibility/period/condition/process/costs; delivery areas/quotations/charges/timing; each contact route's purpose; support hours; business identity/address and support email where applicable. Existing brand evidence also still leaves 56 finish-brand assignments under REVIEW; approval of model display names did not establish their physical manufacturer.

## Photographs still required

The 172 finishes have 187 linked client-source images: 158 finishes have one and 14 have multiple. These are linked source **images**, not a claim that every file is an independently verified camera photograph. Thirteen default galleries still contain one selectable image: DM-005, DM-006, DM-008, DM-009, DM-011, DM-013, DM-014, DM-018, DM-019, DM-020, DM-021, DM-022 and DM-025.

The extra source images already assigned to an exact finish remain in its gallery. No further verified side, rear or fastening photographs were available to add. Nineteen unlinked styling/provenance-review assets were checked and left out; a similar colour, source-folder label or composited backdrop does not establish a new viewing angle of the exact product. No images were generated, borrowed from another colour, duplicated as a new angle or changed in the original Drive.

`output/content-cleanup/photography-by-variant.csv` lists each SKU, actual source filenames/IDs/folders, current gallery counts, existing front-photo review notes and the views to request. Obtain a readable front view where necessary, a case-side/crown view, the actual caseback and the clasp/fastening. Verify or obtain genuine on-wrist photography. Photograph the actual package only after the business confirms its contents. Cropped dial/bracelet studies and styling illustrations are not counted as additional photographs.

## Preview and validation

The existing loopback preview remains private. Its evidence sheet now has a `?view=readiness` view with 172 individually searchable configuration records. The store itself keeps the existing design and shopping routes.

Validation commands:

- `node tests/content-cleanup-rules.mjs`
- `node --test --test-concurrency=1 api/tests/catalogue-content.test.cjs api/tests/storefront.test.cjs api/tests/catalogue-identity.test.cjs`
- `node tests/content-cleanup-preview.mjs`
- `npm --prefix web run build`
- `npm --prefix web run lint`

Browser validation records all active SKU routes, unlisted-route behavior, image URLs, representative distinct configurations, bilingual magazine stories, services, filters and the bag/checkout preview. It does not submit an order or a WhatsApp message. The existing read limiter remains in place; bulk read checks respect its retry window.

The data and photography gaps remain open. Removing placeholder wording does not mark these product pages or the store launch-ready. Nothing was published or pushed.

Completed validation: build and lint passed; 12 backend tests passed; catalogue/content rules and preservation checks passed; 172 active SKU routes, two inactive 404 routes and 309 gallery/detail image URLs passed. Browser checks covered 13 distinct configurations at 1440px and 390px in English and Arabic, all 28 magazine stories in both languages, service pages, filters, comparison, bag and checkout preview. The three rendered copy surfaces were checked separately on 150 page/locale states. Machine-readable results and screenshots are in `output/content-cleanup/validation.json` and `output/content-cleanup/screenshots/`.
