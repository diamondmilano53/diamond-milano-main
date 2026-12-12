# Catalogue-led campaign imagery — private preview

The supplied Titan screenshots are art direction for the shopping hierarchy, large model campaigns, grouped watch banner, brand cards and empty-bag discovery. The existing Diamond Milano green-and-ivory identity and product catalogue remain in place.

## Added

- Men and Women model campaigns, with separate desktop and portrait mobile compositions.
- An upright three-finish Time Me banner with live HTML copy and a confirmed-brand catalogue link. Arabic uses a separately composed background/product placement; dial pixels are never mirrored.
- Model portrait category circles, two large verified-brand shopping cards, six real catalogue destinations in the empty bag, and a darker retail footer.
- The earlier Our Story image is now blue/silver to suit the exact blue-dial watch; the existing main hero remains unchanged.

## Sources and image-generation record

**Tool mode: Built-in image_gen.** The two original fictional adult fashion models and their atmosphere were generated without watches. Exact prompts are in `assets/campaigns/model-campaign-prompts-v1.json`. Full generated background masters and composition masters are retained under `assets/campaigns/`.

Actual watch layers come from the previously approved exact-SKU studio artwork:

- Men's model campaign: DM-002-01.
- Women's model campaign: DM-003-01.
- Time Me group: DM-001-01, DM-001-02, DM-001-03.

These are campaign composites with large foreground product imagery, rather than evidence of wrist fit or endorsement. The product photographs were not redrawn. Exterior background cleanup and uniform scaling were applied; opaque source RGB pixels were checked for changes. Source hashes, source image keys, linked original references, output paths and layout bounds are in `assets/campaigns/model-campaign-manifest-v1.json`.

Optimized desktop/mobile WebPs are in `web/public/editorial/`; regeneration/composition logic is in `scripts/build-model-campaigns.mjs`. Product cards, variant galleries and colour selectors continue using their existing exact selected-finish assets.

## Validation and remaining photography

`tests/campaign-merchandising-preview.mjs` passed at 320, 390, 768 and 1440px in English and Arabic: source hashes, complete watch frames, live-copy clearance, no horizontal overflow, correct gender/brand destinations, and six real empty-bag links. Screenshots and the eight-state report are in `output/model-campaigns/`.

There is no new wrist-fit, rear, case-side or clasp photography. A real model shoot is still required for product-on-wrist photographs; the existing configuration/angle gaps remain tracked separately. No testimonial, customer rating, sales claim, service promise or celebrity endorsement was invented.

Preview: http://127.0.0.1:54958/#for-them-heading . No publishing, price-flow rewrite, Drive modification or real order was performed for this imagery work.
## Time Me wordmark revision

The plain Time Me brand-card label was replaced with a high-resolution transparent wordmark recreated from the client's attached logo close-up using the built-in image-generation tool. The white/light-grey lettering uses charcoal on the white card; the supplied red M/check mark remains red. Prompt and generation provenance: `assets/campaigns/time-me-logo-v1-prompt.json`. The unchanged generated master is retained in `assets/brands/time-me-logo-master-v1.png`; the trimmed and optimized transparent asset is `web/public/brands/time-me-logo-v1.png`. Lint and logo loading/layout/link checks passed at 390 and 1440 pixels in English and Arabic. Screenshots are in `output/time-me-logo/`. This does not modify any watch dial or catalogue image.
