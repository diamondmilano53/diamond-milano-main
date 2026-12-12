# Storefront visual refinement — private preview

## New hero and page hierarchy

The main hero uses a new ivory-stone, blue-recess and silver-platform composition. Desktop, Arabic desktop and portrait mobile artwork are separate optimized assets. The blue-dial DM-002-01 watch uses the existing approved studio cutout, with uniform resizing only; the watch is not redrawn, mirrored or recoloured. Only the empty desktop background is mirrored for Arabic.

Tool mode: **Built-in image_gen**. Exact prompts: `assets/campaigns/signature-hero-v3-prompts.json`. Source hashes, original reference, compositing method and output bounds: `assets/campaigns/signature-hero-v3.json`. Rebuild: `node scripts/build-signature-hero-v3.mjs`.

Final website assets:

- `web/public/editorial/signature-campaign-desktop-v3.webp` and its 1200px version.
- `web/public/editorial/signature-campaign-desktop-rtl-v3.webp` and its 1200px version.
- `web/public/editorial/signature-campaign-mobile-v3.webp` and its 540px version.

Headline, supporting copy and CTA remain HTML in both languages. Existing admin copy/image overrides remain supported. The main hero is still, with no arrows, dots or play/pause bar. The launch strip remains directly below it, followed by the category circles. The top announcement now says the launch sale is live in English and Arabic. It loops continuously without a pause button; the OS reduced-motion preference stops the animation.

## Scroll interactions

The curved carousel now moves physically right as the document scrolls down and reverses when scrolling up, in English and Arabic. GSAP ScrollTrigger pins the stage and drives the bounded horizontal scroll position; the carousel still supports native horizontal swipe, arrow buttons and keyboard navigation. Reduced motion turns off page-driven movement.

The product gallery displays the selected finish's actual linked images as sticky stacking cards. Each image opens the shared zoom dialog with its correct source and dimensions, and closing the dialog restores focus to its trigger. Thumbnail selection brings the selected image to the front of the stack. Reduced motion uses an ordinary image list. No additional source angle or product photo was invented.

## Visible text cleanup

- Removed the repeated Studio interpretation badge from cards and gallery images; accessible image descriptions still identify approved artwork and genuine styling illustrations where relevant.
- Removed the repeated Replica design label from product cards and product pages, without adding an authenticity claim or changing the verified watch-brand field.
- Removed the visible Product reference specification/comparison row and standalone product-page SKU line. SKU/variant IDs remain in route bindings, data attributes, admin records and ordering data.
- Updated contact/story wording to ask for the watch name and chosen finish, matching the new presentation.

## Validation

The new hero framing check covers 320, 360, 390, 768 and 1440px in English and Arabic, including whole-watch bounds and separation from the live copy. Page-driven carousel checks cover 1440, 768 and 390px in both languages, including reversal, manual controls, reduced motion and absence of hero controls.

The gallery cleanup journey checks the exact source-image list, sticky overlap, secondary-image zoom, focus restoration, thumbnail selection, colour change, preserved SKU/price in the bag and checkout, removed visible labels, responsive overflow and reduced motion. Catalogue invariants confirm all 172 active finishes and existing names, image assignments, audiences and brands. The source catalogue hash is unchanged by the UI work. Production build and ESLint pass.

Results and screenshots are under `output/gallery-cleanup`, `output/arc-page-scroll` and `output/gulf-redesign`. No real order or WhatsApp message was sent. Nothing was deployed, pushed, written to a live database or changed in the source Drive.

Private preview: http://127.0.0.1:54958/ .
