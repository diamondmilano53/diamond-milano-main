# Client listing and storefront release

15 December 2026. This release contains the eight approved feature groups: simplified merchant listing, editable automatic Arabic drafts, transparent product sharing and removal of the availability explanation panel, exact-finish recently viewed history, availability filtering and stock guards, quantity-preserving finish navigation, Arabic error pages and product social metadata, and the disabled optional GA4 adapter.

## Merchant workflow

Products opens a searchable watch list. Add watch asks for photographs, English name, colour, audience, numeric KWD price and quantity, followed by a review dialog. New colours start at 100 units; editing an existing colour retains its current quantity. Adding a colour clears photographs so the merchant must select that finish's own image. The detailed editor and catalogue management table remain optional tools.

Arabic suggestions are drafts in the editing form, not automatic product publications. A merchant's manual Arabic edit survives English edits and form redraws. Numbers and product references are validated. Suggestions can fail safely; the operator can retry or enter Arabic. The existing authenticated, CSRF-protected backend calls a fixed private Cloudflare Workers AI gateway. Role checks, request limits and a database-backed daily budget apply (20,000 English characters and 100 model calls). Secrets remain server-side. No product text is stored by the application until the operator saves it. Existing technical facts are not inferred by this feature.

Existing full-editor submissions can include catalogue revision and quantity snapshots. A stale form receives a conflict instead of overwriting a delivery-time stock deduction. IDs, URLs, prices, photographs and inactive variants retain their existing identities.

## Verification

- Production OpenNext build and scoped TypeScript lint.
- Six isolated translation/catalogue integration checks, including staff permissions, CSRF, failure handling, unchanged numbers/references, daily budget and stale stock protection.
- Twelve existing catalogue, verified-content and workspace regression checks.
- Cloudflare gateway/proxy checks plus availability, exact-finish history and consent/event unit checks.
- Disposable local admin browser check: real Arabic inference, reviewed test-only save, quantity 100, Arabic manual-edit protection through redraw, desktop and mobile RTL.
- English and Arabic shopping checks: all four price tiers, quantity/subtotals, bag persistence, wishlist/compare, checkout summary, availability filters and delayed JustDate edition navigation.

All order submissions and outbound WhatsApp navigation are blocked in public storefront regression checks. Admin listing writes use only the explicitly guarded in-memory preview. Live verification must remain read-only apart from sign-in and a fictional translation request; no live product save or real order is required.

GA4 is not enabled. No measurement ID or manual-collection readiness setting is introduced. The separately requested Web Push order alerts are not part of this release.
