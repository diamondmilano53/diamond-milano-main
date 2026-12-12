# Launch prices — private preview

The source is `C:/Users/Ayush/Downloads/Diamond Milano Launch Prices.xlsx`, **Every SKU**, active rows 8–179 (SKU in column B, price in G). Workbook SHA256: `fddbc0353b27ea53020576d08630ed1a17069f9641a1145574ff585773188471`. The workbook was read without modification. Cached formula values were checked against their explicit By model precedents.

## Reconciliation

172 active finishes across 28 model groups were updated by exact SKU: 38 at KWD 10.000, 44 at KWD 11.000, 38 at KWD 12.000 and 52 at KWD 13.000. No missing or duplicate SKU, status mismatch or other exception was found. The 20 additional Unisex placements retain their existing single SKU price. Inactive DM-002-02 and DM-021-05 remain unchanged.

The per-SKU audit is `output/launch-prices/reconciliation.json`; the final read-only check is `output/launch-prices/final-preview-audit.json`. Source/native before-and-after snapshots are in `var/launch-prices/` and are local audit files.

## Supported pricing path

The local preview reads its catalogue from the isolated API. Prices were applied through the same authenticated native variant PUT route used by the admin: `/api/storefront/admin/native/products/:id/variants/:variant`. Each active variant has an explicit decimal-KWD selling price and `price_on_request=false`, so its unchanged parent fallback cannot hide the new price. No admin pricing interface or checkout code was rewritten. The private source catalogue seed contains the same exact-SKU prices for preview restarts.

All non-price catalogue data, native IDs, URLs, stock, variants, records and the two inactive entries were checked against the pre-import snapshots. No live database or deployment was used. Preview order count stayed at zero.

## Homepage strip

The bilingual ivory strip directly below the main hero links to Men and Women. Starting prices are derived from active, published, in-stock variants; unknown or unavailable stock does not qualify. Current eligible starting prices are 10 KD for Men and 12 KD for Women. No discount, crossed-out price or countdown was added.

## Validation

- Build and lint passed.
- Exact-SKU rules and catalogue/content/merchandising invariant checks passed.
- Four price samples were checked in English and Arabic at 390px and 1440px: DM-002-01 (10), DM-001-01 (11), DM-002-04 (12), DM-003-01 (13).
- Each journey checked the collection card, selected finish, product price, quantity-two bag subtotal, checkout summary and unsent WhatsApp draft.
- JustDate edition transition DM-002-01 → DM-002-04 changed 10 → 12; Tonneau Sport closed/open transition DM-009-02 → DM-009-05 changed 10 → 11 through their existing exact-SKU links.
- The read-only canonical cart quote was checked with native IDs. Order creation was intercepted locally; WhatsApp navigation was blocked. No order or message was sent.

Browser results and screenshots are in `output/launch-prices/`. Preview: http://127.0.0.1:54958/#launch-strip . This work has not been published.
