# Homepage scroll effects — private preview

The ten supplied references are adapted to the existing Diamond Milano homepage. The opening logo reveal remains in place. GSAP 3.15.1 ScrollSmoother now replaces Lenis; ScrollTrigger drives the pinned horizontal watch sequence and keeps the existing sticky content aligned. The catalogue, pricing, URLs, stock and ordering implementation are unchanged.

## Effect map

1. **Layered parallax** — the main campaign artwork and live copy move at different rates. Reference: https://firewatchgame.com/ .
2. **Pinned heading** — the Signature Edit headline stays in view during the desktop watch story. Reference: https://lenis.dev/ .
3. **3D card zoom** — the studio watch frame and collection panels use perspective and a scroll-driven entrance scale. Reference: https://zentry.com/ .
4. **Line-by-line reveal** — the Signature Edit and Our Story headings reveal on separate lines while retaining one readable text alternative. Reference: https://lusion.co/ .
5. **Sideways text** — the oversized signature ribbon moves horizontally as the page scrolls, with reversed direction for Arabic. Reference: https://gsap.com/ .
6. **Card arc carousel** — six real, active finishes follow a curved layout. The section stays in view while downward page scrolling moves all six cards physically right; scrolling upward reverses the movement. Its distance comes from the actual horizontal overflow, with no empty translated track at either end. Native swipe, previous/next buttons and arrow keys remain available. Reference: https://osmo.supply/ .
7. **Fixed 3D object** — the existing Diamond Milano monogram is rendered with layered SVG depth and CSS perspective, and rotates while its story remains pinned. This is a decorative brand emblem, not a reconstructed watch or an invented product view. Reference: https://dogstudio.co/ .
8. **Stacking cards** — the two collection panels stack during desktop scrolling, using the clear approved images for DM-007-01 and DM-003-01. Reference: https://cuberto.com/ .
9. **Focus-frame slider** — the watch story changes exact studio photographs inside a framed, perspective stage. Reference: https://obys.agency/ .
10. **Scroll-triggered demo** — scrolling moves between DM-002-01, DM-002-03 and DM-002-14. Each state shows its actual finish name, price and exact-SKU product link. An explicit finish selection stops automatic changes for that visit. Reference: https://spline.design/ .

## Responsive and accessibility behavior

Desktop pinning is enabled above 900px only when the viewport is taller than 700px. Phones, tablets and short windows use normal document flow. The horizontal carousel retains touch, button and keyboard controls. The existing OS reduced-motion preference disables smoothing, pinning, parallax, text movement, perspective movement and scroll-driven finish changes; the finish controls remain usable.

Content is visible without the animation controller. New CSS applies only while the homepage is mounted. The controller cancels its frame, observers and event listeners on navigation. Measurements are batched before style writes, and only nearby sections are processed. The GSAP lifecycle is reverted on route, language and reduced-motion changes. Fixed header tools, the bag purchase bar and other overlays remain outside the transformed content. The existing nearby-section controller is updated by the smoother as well as native scrolling.

The watch photographs are existing approved assets. No image, dial, case, strap, angle or technical specification was generated for this work. All new product paths are built with the existing exact-finish URL helper. The curved cards reuse the working ProductCard component.

## Validation and preview

- Production Next.js build and ESLint passed.
- `tests/cinematic-scroll-preview.mjs` checks all ten placements, actual scroll changes, pinned heading stability, 3D transforms, carousel controls, exact image/SKU/price bindings, explicit-choice priority, responsive overflow, live reduced-motion changes and route cleanup.
- `tests/storefront-motion-preview.mjs` passed desktop/mobile English and Arabic, including intro completion, skip/Escape/session behavior, scroll smoothing, native phone touch, gallery zoom scroll locking and focus restoration.
- The source catalogue hash is checked before and after the new browser journeys. Real order creation is blocked by the tests.
- The new motion journey passed at 1440, 768 and 390px in English and Arabic (six contexts). Separate 320px phone and 1280×600 landscape checks passed in both languages. An initial reduced-motion 320px context also passed.

Screenshots, JSON results and desktop/mobile WebM recordings are saved under `output/cinematic-scroll/`. The `scroll-preview-desktop-ready.webm` and `scroll-preview-mobile-ready.webm` versions omit development-build loading frames. Recording can be repeated with `node scripts/record-cinematic-preview.mjs` against the isolated loopback preview only.

Preview: http://127.0.0.1:54958/#signature-in-motion . This work is not deployed or pushed. No live database, Drive source file, real order or WhatsApp message was changed or sent.

## Current scroll validation

The latest CLI-driven Playwright journeys and screenshots are saved under `output/playwright/scroll-gap-audit/`. They supersede the older Lenis-specific recordings. The announcement is a continuously repeating English/Arabic marquee with no pause button. Reduced motion uses native scrolling and disables the pinned horizontal sequence. Short viewports below 600px also retain a normal horizontal rail.

Checkout and account routes keep immediate native form scrolling while GSAP manages their layout. This prevents focus from moving a control between pointer-down and pointer-up. Native touch layouts omit the fixed-wrapper header spacer. Browsing pages retain ScrollSmoother easing and the scroll-driven watch rail.
