# Diamond Milano private storefront review

Prepared on 13 December 2026. This implements both supplied refinement briefs in the existing Next.js storefront. The owner has approved publication with the selected motion mix below.

Open the interactive preview at http://127.0.0.1:54958/ and the actual screenshot comparison at http://127.0.0.1:54959/. Both listen on this computer only. A local copy of the comparison is saved at [index.html](../output/playwright/refinement/index.html).

The owner selected the final mix in the private animation review and approved publishing it. Keep smooth scrolling, the logo reveal, video hero, layered parallax, pinned watch story, sideways text, focus-frame treatment and scroll-driven finish changes. Disable line-by-line reveals, card zoom, the moving watch carousel, rotating 3D emblem and stacking cards/photos. The shared configuration is web/src/data/motion-settings.json and is applied in server HTML as well as client interactions.

The private animation review remains available at http://127.0.0.1:54959/animations.html. Its comparison overrides are restricted to localhost. It cannot override the approved public mix using a customer URL.

## What changes

- The full header receives one opaque surface after scrolling begins, including both desktop rows. Its colours, logo and icons respond to the section and selected theme. A compact single row serves tablets and phones.
- A sun/moon control switches between light and dark mode. Light is the default. The browser remembers the choice and updates the header immediately.
- Original homepage sections remain with the approved effects enabled and the five unchecked effects disabled. The carousel is available for manual browsing. The updated cards, fonts, themes, header and checkout refinements are retained. The original blue watch editorial image replaces the rejected storefront sign photograph.
- Cards use a shared aspect ratio and neutral image canvas, serif model names, exact finish choices, actual brand labels, accurate prices and a clear View watch link.
- Model browsing displays 28 cards with 172 active finishes. Finish browsing displays 172 cards across those same 28 model IDs. Search and filters constrain both the visible groups and available finishes.
- The mobile product title and price appear before the gallery. For DM-002-01 at 390px, the title moves from approximately 2,606px to 184px down the document.
- Desktop product photographs remain accessible with stacking motion disabled. Mobile keeps the title and price before its single-photo swipe gallery, counter, thumbnails and enlargement. JustDate editions and Tonneau dial changes retain their exact SKU, price, images, stock and cart selection.
- A compact mobile purchase bar shows the selected photograph, finish, price and availability.
- Reusable cart item cards show unit price, quantity and line total. Cart and checkout summaries show verified free Kuwait delivery and a request total, with confirmation and payment arranged on WhatsApp.
- Floating customer care starts as a small button. Help opens only when requested and can be dismissed. It yields to fixed shopping controls and is hidden in cart and checkout.
- About and Contact retain the verified Shop 21 address and clearly identified contact roles. The storefront sign photograph has been removed from the homepage and business pages at the owner’s request. Warranty and return information remains an enquiry where terms are unresolved.
- Product photographs retain their original colours in both themes. Dark mode changes interface surfaces and text, including secondary labels, errors, placeholders and selected controls.

## Important files

| Area | Files |
| --- | --- |
| Shared system and themes | web/src/app/layout.tsx, refinement.css, dark-mode.css |
| Header and support | header.tsx, header-surface.ts, theme-toggle.tsx, gulf-utilities.tsx, icon.tsx |
| Homepage | home.tsx, campaign-hero.tsx, campaign-merchandising.tsx, client-care.tsx |
| Catalogue and cards | collection.tsx, product-card.tsx, catalogue-refinement.css, lib/filters.ts |
| Product and gallery | watch-detail.tsx, photo-viewer.tsx, product-refinement.css |
| Cart and checkout | bag.tsx, checkout.tsx, commerce-refinement.css |
| Business content | information.tsx, business-refinement.css |
| Grouping checks | tests/catalogue-model-grouping.mjs |

## Validation

- Requested 390, 768, 1150 and 1440px widths checked for homepage, catalogue and product layout, header collisions, navigation, filters and horizontal overflow.
- English and Arabic RTL checked. Normal scrolling and reduced motion checked separately.
- Canonical grouping and existing catalogue rules pass.
- JustDate and Tonneau edition changes update the URL, selected image, price, sticky purchase controls and cart variant.
- Quantity edits and removal produce correct line totals and subtotals. Existing numeric KWD values and stock validation are retained.
- Checkout tested in an isolated database, with WhatsApp navigation intercepted. One click creates one request, and saved details refill correctly.
- The normal-motion header check passed in both scroll directions and on SPA route changes without browser errors.
- Restored page-linked carousel movement is verified physically right when scrolling down and left when scrolling up, including English and Arabic. Desktop photo-stack translation and mobile gallery selection are verified.
- Isolated admin order TEST-000023 saved the customer name, phone, email and full address, SKU DM-015-07, quantity 2, unit price KWD 12.000 and total KWD 24.000. The exact image matched the source file by SHA-256. The invoice remained unavailable before payment and rendered after payment/fulfilment were recorded on that fixture.
- Admin screenshots and the printable test invoice are in output/playwright/admin-order-verification. No live database writes or real WhatsApp messages were used.
- The production Next.js build, TypeScript and focused lint checks pass.
- Dark-mode text is checked using actual computed foreground/background colours, with screenshots for visual inspection. Photographic and gradient backgrounds require visual assessment.

## Remaining owner decisions and assets

Read the [owner checklist](refinement-owner-checklist.md), [172 exact-SKU fact rows](refinement-facts-by-sku.csv) and [94 exact-SKU primary-photo review rows](catalogue-primary-photo-review.csv).

All ten core specification fields remain unresolved across 172 active finishes. Policy terms, fit/adjustment, package contents and supplier verification must come from the business. Fifty-six active brand records remain marked REVIEW. A consistent canvas cannot recover unreadable dial details or turn packaging photographs into verified new angles.

The rejected optimized storefront sign photograph has been deleted from the project. The original user attachment is unchanged. Current ordering and care contacts remain controlled by the existing store configuration. No product photograph was regenerated, no technical claims were borrowed from luxury-brand websites, and no new reviews or sales claims were invented. See the [release cleanup record](release-cleanup.md) for removed assets and local caches.

Prices, product IDs, variant IDs, existing routes, customer records, stock and WhatsApp checkout behavior are preserved. No real order or WhatsApp message was sent.
