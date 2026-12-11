# Source architecture audit

Source project: Mikyaj backend (read-only extraction). No production connection was made.

## Actual implementation inspected

Express entrypoints backend/server.js and app.js mount /api routes; pg handles PostgreSQL. JWT admin sessions use database account/session-version checks; customers use protected cookie sessions and owner-scoped addresses. The active catalogue separates visibility and availability, has bilingual copy/SEO, image ordering, variants and additional categories. Source checkout locks product/variant rows, reloads prices, computes integer minor-unit discounts, reserves stock, uses idempotency fingerprints and snapshots order item names/prices. Orders, payments, refunds and cash receipts are distinct ledgers. Returns enforce partial-item quantities and record history.

## Source route inventory

- admin-auth.js
- admin-drivers.js
- admin-orders.js
- admin-refunds.js
- banners-admin.js
- brands.js
- catalog-admin.js
- categories.js
- checkout.js
- config-admin.js
- content-admin.js
- customer.js
- discounts-admin.js
- driver-auth.js
- driver-orders.js
- events.js
- health.js
- listing-billing-admin.js
- manage.js
- operations-admin.js
- order-documents-admin.js
- page-visits-admin.js
- payment.js
- product-fields.js
- products.js
- return-evidence.js
- returns-admin.js
- seo.js
- store.js
- translations.js
- variants-admin.js
- webhook.js

## Extraction decisions

Reused and adapted: catalogue/filter/sort, product CRUD, category/brand organization, variant APIs, discount combinations/redemptions, product content sections, transactional checkout, fulfilment transition validation, stock restoration, cash ledger, partial returns and private evidence.

Replaced in the copy: database/env bootstrap, customer/admin auth boundary, public settings/address validation, media processing/storage, payment callbacks/provider abstraction, financial refund/reconciliation facade, generic dashboard/reports. These changes remove domain/country/frontend assumptions and unsafe secret fallbacks.

Excluded: drivers/assignments; legacy frontend pages/SEO templates; deployment files; scraped catalogues; product imports; personal listing-work billing; weekly journal content; tracking integrations; all source data/secrets.

Source MyFatoorah verification and transaction models were inspected. The optional adapter is explicit, environment configured and never called by default tests. The mock provider persists synthetic payment state so restarts and repeated events can be tested.

## Limits and operational findings

The source code has frontend-logo watermark dependencies, Kuwait-only phone/address/delivery rules and default 10 KWD free shipping. They are not copied as defaults. Source customer auth falls back to the admin secret; the export requires independent strong secrets. Source legacy order-detail endpoints still query dedicated driver tables; exported order APIs omit that dependency. Source refund logs can include raw errors; exported logs contain request IDs and error codes only. Legacy source reports are not accepted as verification evidence for this export.
