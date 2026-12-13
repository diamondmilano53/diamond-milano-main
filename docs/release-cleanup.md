# Approved release cleanup

13 December 2026. The approved storefront and animation configuration were published in commit `42a1b23` before this cleanup began. Both the Render backend and Cloudflare storefront were verified live.

Removed 664,133,118 bytes (about 633 MiB) locally:

- Inactive `web/.next-test`, `web/.next/cache`, `web/.open-next` and package cache directories.
- The rejected optimized shop-sign photograph in `var/private-assets`.
- Seven unused public editorial copies: `aplus-bracelet-finish.webp`, `aplus-dial-character.webp`, `aplus-personal-expression.webp`, `aplus-sculptural-form.webp`, `style-classic.webp`, `style-gold.webp` and `style-sport.webp`.

Removed unused `.refined-home`, `.home-brand-links`, `.home-store-intro`, `.home-store-actions` and `.business-shop-photo` styles after checking that current components do not use them. Shared navigation, theme, support, card and motion styles are retained.

Catalogue images, the active hero video, selected editorial assets, gallery photographs, original source records, review evidence, credentials and the working local preview were preserved. Disabled effects remain available to the private animation comparison and are not deleted as dead code. Original user attachments, Drive files, R2 objects, prices, stock and production customer data were unchanged.

Build caches are disposable and will be recreated by future builds. Repository assets still referenced by source records or build utilities were retained rather than classified as unused from appearance alone.

Validation: catalogue grouping and SKU rules, Cloudflare worker routing, Git whitespace checks, live origin allow/reject checks, and desktop/mobile browser checks in English/Arabic with both themes. No real order or WhatsApp message was submitted.
