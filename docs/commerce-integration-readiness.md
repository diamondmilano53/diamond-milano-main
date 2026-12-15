# Commerce integration readiness

14 December 2026. The existing storefront keeps its WhatsApp order flow. Features listed as backend-only below are not presented as working customer controls.

| Capability | Current operational path | Remaining integration |
| --- | --- | --- |
| Cart and exact finishes | Browser-persisted SKU selections, quantities, wishlist and comparison; current catalogue prices | Browser state is not an abandoned-cart recovery service |
| Order creation | `/api/storefront/orders` reloads and locks canonical product/variant records, validates stock, snapshots prices and uses a request key | Same-key retries are idempotent; a newly opened checkout can create a new request |
| Customer details | Optional device account with secure cookies, saved delivery details and registered-account order history | Guest WhatsApp requests do not expose a public tracking token or carrier tracking |
| Photos and invoices | Exact SKU, selected-finish photo, product link, address and store identity are snapshotted; protected invoice printing follows recorded payment | Supplier facts and additional verified photographs remain business inputs |
| Payment and delivery | The owner records WhatsApp payment in admin; new orders deduct stock once when delivery is confirmed. Legacy orders already reserved at payment are not deducted twice | MyFatoorah, COD and generic online checkout APIs are separate capabilities, not the current storefront checkout; require merchant configuration and end-to-end integration |
| Coupons | Generic quote/checkout APIs have server discounts, eligibility and redemption limits; admin can manage discounts | WhatsApp checkout does not apply those discounts. Do not add a coupon input without integrating its totals, usage and payment lifecycle |
| Gift message | Saved on the order without leaking into the customer's saved delivery notes | Gift wrapping, its fulfilment and any charge are unconfigured |
| Returns | Protected customer order ownership and delivered-order return/evidence APIs, plus admin review | The public Returns page is a WhatsApp enquiry. A customer request UI and approved written policy are still needed |
| Reviews / back in stock | No operational review or SKU notification service | Genuine review collection/moderation, notification consent and delivery infrastructure are required |
| Newsletter | Explicit-consent subscriber storage and owner export | An email provider and unsubscribe/delivery workflow are not connected |

Read-only validation includes 32 passing isolated tests across checkout profiles, storefront orders and generic commerce. Tests use an in-memory database and mock payment/media providers. No real order, payment or message was sent.

## Optional GA4 adapter

The adapter is disabled unless the server supplies both a valid `GA4_MEASUREMENT_ID` and `GA4_MANUAL_COLLECTION_READY=true`. No ID or readiness flag is supplied by the implementation. With the gate off, there are no analytics controls or external scripts.

Before setting the readiness flag, the business must configure its GA4 web stream for manual collection: turn off Enhanced Measurement/history page views, site search, automatic form/event detection and user-provided data collection. `send_page_view:false` alone does not disable Enhanced Measurement history events. Confirm the stream settings and inspect the actual collection requests before activation. See Google's [page-view guidance](https://developers.google.com/analytics/devguides/collection/ga4/views?client_type=gtag) and [enhanced measurement settings](https://support.google.com/analytics/answer/9216061).

When configured, English/Arabic controls require explicit opt-in before loading Google's tag. Essential-only is the default until a choice is made. Privacy settings can revoke consent. Do Not Track and Global Privacy Control override permission. Consent is independent of newsletter and order-processing consent.

Supported manual events are `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `begin_checkout` and `share`, with canonical exact SKU IDs, quantities and numeric KWD values. Missing prices are omitted. Events exclude contact details, arbitrary URLs, query strings, search text and full referrers. Private account/admin paths are excluded. Cart hydration, component rerenders and repeated event IDs do not create duplicate cart actions. Opting in records the current page/finish, not a backlog of past actions.

Only the five `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content` values are considered after opt-in. Values are length/character checked, long numeric sequences are excluded and the result is stored in session storage. Click IDs, arbitrary parameters and full referrers are ignored. Withdrawal clears session attribution. Campaign names must never contain personal information.

`dm:commerce` is a local sanitized event bridge. Product sharing uses `dm:product-share` with an approved method and exact SKU; its raw URL is not forwarded to analytics. The implementation follows Google's [ecommerce event format](https://developers.google.com/analytics/devguides/collection/ga4/ecommerce?client_type=gtag) and [privacy controls](https://developers.google.com/tag-platform/security/guides/privacy).

There is deliberately no `purchase` event on request saving, order-reference creation or opening WhatsApp. Verified manual payment needs a separate server-side, consent-aware conversion integration with a durable deduplication key. Meta Pixel/Conversions API, abandoned-cart messaging and automated recovery remain unconfigured integrations; no placeholder tracking IDs or custom Meta transport were added.
