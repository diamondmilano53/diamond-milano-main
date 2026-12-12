# Diamond Milano private redesign

The active preview applies DESIGN-gulf.md to the existing Next.js storefront. It is Kuwait-based, uses KWD, and has no country or currency selector. The previous Titan-inspired presentation is saved locally in `var/design-versions/titan`; `checkpoint.json` lists the presentation files to restore. Product data is outside that checkpoint.

## Implemented

- Marcellus/Figtree for English; El Messiri/IBM Plex Sans Arabic for Arabic. Fonts and their OFL licences are served locally.
- White and sand retail surfaces, restrained gold details, the Diamond Milano green logo and forest-green main campaign.
- A pausable bilingual information strip using actual store information rather than promotional claims.
- Prominent search, existing mega menus, six catalogue-backed category bubbles, and four controlled campaign slides.
- Featured watches, men’s and women’s panels, two real collection destinations, gift ideas, brand links, customer care and WhatsApp assistance.
- Shared product cards, collection controls, accessible galleries, purchase controls and selected-finish links.
- Optional gift message, saved in the existing order notes and included in the WhatsApp review message. Gift and delivery notes share the existing 300-character order-notes limit. No gift-wrap promise or payment method was added.
- Arabic artwork places the unchanged campaign watch on the left for right-to-left copy. Logos, dials and watch photographs are never mirrored.

The ticker pauses on hover/focus and has an explicit pause control. Campaigns have previous/next, direct selection and pause controls; autoplay is disabled for reduced motion.

## Images

The user requested the existing approved studio image instead of the initial original-photo cutout. The active JustDate/Datejust campaign uses DM-002-01’s assigned `aplus-r03-v02.webp`, referenced to `IMG-20261105-WA0058.jpg`. The approved artwork and source catalogue files remain unchanged.

Built-in image generation created two empty forest-green environments only. A deterministic alpha extraction, uniform resize and placement composites the approved artwork into desktop, mobile, Arabic desktop and editorial scenes. No new dial, logo, case, bracelet, wrist or rear view is generated.

- Masters and source manifest: `assets/campaigns/datejust-dm00201-manifest-v1.json`
- Exact prompt set and tool mode: `assets/campaigns/generation-prompts-v1.json`
- Optimised WebP files and smaller responsive versions: `web/public/editorial/datejust-dm00201-*`
- Other campaign slides reuse exact assigned approved artwork for DM-001-02, DM-003-01 and DM-004-01.
- Product cards, swatches, galleries, bag and checkout retain their exact-finish image assignments. No A+ production run was restarted.

## Business and photography gaps

Unchanged source records cover 28 model groups and 172 active finishes. All existing numeric-price bindings, URLs, variant IDs, audience assignments and ordering routes are preserved.

No supplier technical facts were inferred from another manufacturer’s website. The private readiness list still tracks 1,720 unresolved technical-field slots across 172 finish configurations. Complete movement, dimensions, case/strap/crystal materials, water resistance, working functions, fit, included items and warranty from verified supplier records.

Use the existing lists:

- `output/content-cleanup/missing-facts-by-variant.csv`
- `output/content-cleanup/supplier-fact-checklist.csv`
- `output/content-cleanup/photography-by-variant.csv`
- `output/content-cleanup/content-readiness.json`

158 finishes have one linked client photograph and 14 have multiple linked images. Extra source angles still need provenance/accuracy checks. A genuine unwrapped front, side/crown, caseback, fastening, wrist and confirmed packaging photograph should be obtained where missing. Approved campaign art and crops do not count as new viewing angles.

The brief’s free delivery, instalments, cash on delivery, gift wrap, authenticity guarantees, review/KPI figures, discounts and seasonal offers were not substantiated by the business. They are not presented as current services. Price bands stay hidden until actual numeric prices support them; arrival, movement and gift-set sections need verified records before they can be populated.

## Preview and verification

Store: http://127.0.0.1:54958/

Private per-SKU checklist: http://127.0.0.1:55018/?view=readiness

Validation artifacts: `output/gulf-redesign`.

The campaign framing check covers English/Arabic at 320, 360, 390, 768 and 1440 pixels. Full shopping checks use an intercepted mock order response; no real order is saved and no WhatsApp message is opened or sent. The production build, lint, merchandising rules and content rules are checked locally. No deployment, push, domain change or Drive edit is part of this preview.
## Final validation

- Production Next.js build and ESLint pass.
- Catalogue/content rules confirm all 172 active finishes, 28 groups, exact image assignments, pricing bindings, legacy links and 1,720 unresolved fact slots are preserved.
- Twelve backend catalogue, identity, inventory and WhatsApp-order tests pass against local test databases.
- Full Playwright journeys pass at 390 and 1440 pixels, in English and Arabic: search/reset/keyboard controls, both brands, Men/Women counts, all-finish view, selected finishes, zoom, wishlist, compare, quantities, bag and the mocked WhatsApp review flow. Each journey recorded one intercepted mock request and no external writes.
- Campaign framing passes in both languages at 320, 360, 390, 768 and 1440 pixels. The main watch stays inside the frame, with copy clear of it.
- Additional layouts at 320, 768 and 900 pixels check all campaign headlines. The Time Me overlap shown in the supplied screenshot is fixed. Narrow shopping layouts and oversized combined gift/delivery notes are checked; the invalid form makes no request.
- Screenshot and JSON records are in `output/gulf-redesign`, including `checks.json`, `campaign-framing.json`, and the latest tablet `narrow-layouts.json`. Earlier narrow-phone and 900px campaign screenshots are retained alongside them.

The source Drive and published deployments were not changed. No real customer order or WhatsApp message was submitted.
## Our Story image revision

The Our Story feature now uses the version 2 midnight-blue and silver studio composition in `web/public/editorial/datejust-dm00201-editorial-blue-v2.webp`, with a separate portrait mobile composition. This replaces only the green Our Story imagery. The main hero and all product/variant assignments remain unchanged.

The approved DM-002-01 studio artwork is reused without recolouring or redrawing. The built-in image-generation tool created the empty setting. Exact prompt: `assets/campaigns/editorial-blue-prompts-v2.json`. Source hashes, composition positions and output paths: `assets/campaigns/datejust-dm00201-editorial-blue-v2.json`.

ESLint and targeted Playwright checks pass at 390, 768 and 1440 pixels in English and Arabic. Screenshots and results are in `output/editorial-blue`. The whole watch stays visible and the live copy remains separate from the image. This revision remains private.
