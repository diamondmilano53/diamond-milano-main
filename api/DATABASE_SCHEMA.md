# Database schema

One empty migration: src/db/migrations/001-core.sql. PostgreSQL is the production database; isolated tests use embedded PostgreSQL (PGlite), which runs actual SQL and is forbidden in production. Migrations are transactional and checksum-tracked in schema_migrations. No dump or source data is included.

Tables: admin_users, customers, customer_addresses, store_settings, categories, brands, products, product_images, product_category_memberships, product_variants, offers, discounts, order_reference_counter, orders, order_items, discount_redemptions, payments, refunds, order_status_history, return_requests, return_history, return_evidence, cash_transactions, admin_audit_log, admin_saved_views, media_assets, mock_provider_payments, mock_provider_refunds, schema_migrations.

## admin_users

Bcrypt password hash, unique email, role and token_version. No default account.

## customers

Unique email, bcrypt password hash, status and session version. Never expose hashes.

## customer_addresses

Customer-owned international address; country/region plus optional governorate/block for compatibility. Customer ID checked on every read/write.

## store_settings

key/value JSONB allowlisted non-secret business settings. Credentials and provider selection use environment variables, not DB.

## categories

Bilingual names, unique slug, image/alt, priority, status and optional badge.

## brands

Names, unique slug, image/alt, priority and status.

## products

Unique slug/source identity; bilingual descriptions/directions/SEO, SKU/barcode optional, primary category/brand, prices, currency, availability, nullable tracked quantity, priority, variants flag, private custom fields and archive timestamps. Zero prices permitted. Price precision is 0–3 decimals.

## product_images

Product FK, unique image order, media URL, dimensions and bilingual alt. First ordered image is primary; URLs remain provider-backed.

## product_category_memberships

Many-to-many extra categories; composite PK prevents duplicates. Primary category stays independent.

## product_variants

Product-owned named option (size, pack, model or colour), optional colour, image and stock quantity; enable switch controls storefront visibility. At least one of the English/Arabic names is required. Pricing uses the parent product; independent option prices are not implemented.

## offers

One product or category percentage promotion with schedule/priority; best eligible single offer is applied. Fixed and code promotions use discounts.

## discounts

Scheduled CODE/AUTOMATIC PRODUCT/ORDER/BXGY/SHIPPING promotions, fixed or percent, target IDs, limits and explicit combines flag.

## discount_redemptions

Unique discount/order consumption with hashed customer key, amount and released flag. Cancellation releases usage.

## order_reference_counter

One safe reference row, initially 0, transactionally increments; prefix/digits configured in environment.

## orders

Unique order number/idempotency key, hashed tracking token, checkout fingerprint, international address JSON snapshot, monetary snapshots/currency, customer association, fulfilment status and delivery range.

## order_items

Immutable purchased names, variant names, quantity and price_at_purchase. Product/variant FKs retained; products are archived, never physically removed by normal APIs.

## payments

Payment truth PENDING/SUCCESS/FAILED; provider/invoice unique, verified amount/currency/order reference. Success cannot regress on a later failure event.

## refunds

Payment/order FK, amount/currency/reason, unique request key and provider reference. SUCCESS, PENDING and UNKNOWN reserve refund balance.

## order_status_history

Append-only transitions, reason, optional admin actor and timestamp; no drivers.

## return_requests

Partial product quantities, reason and state. Previously requested quantities prevent duplicate returns.

## return_history

Status/audit history for each return.

## return_evidence

Private UUID WebP images stored in database; only owner or admin can access.

## cash_transactions

Actual COD collection/refund ledger, unique request key and unique collection per order. Refund cannot exceed collected cash.

## admin_audit_log

Administrative action/entity/details without password/token/provider secrets.

## admin_saved_views

Unique per-admin saved catalogue filters.

## media_assets

Only newly uploaded managed media metadata; provider IDs used for safe explicit orphan deletion.

## mock_provider_payments

Synthetic development provider invoice state; no external calls.

## mock_provider_refunds

Synthetic provider refund state and unique replay key.

## Status rules and money

Product visibility: ACTIVE, INACTIVE (API alias UNLISTED), ARCHIVED; stock: IN_STOCK/OUT_OF_STOCK. Category/brand archive uses INACTIVE. Variant status: DRAFT/ACTIVE/ARCHIVED. Order: PENDING_PAYMENT → CONFIRMED → PROCESSING → READY_FOR_DELIVERY → OUT_FOR_DELIVERY → DELIVERED; CONFIRMED/PROCESSING may dispatch directly. Pending/confirmed/processing can cancel. Full received returns set RETURNED; partial returns keep fulfilment state. Payment is a separate ledger: never orders.status=PAID.

Database NUMERIC(18,3); pricing/discount calculations use configured integer minor units. Set currency/decimals before accepting orders; do not change currency in a store with existing financial history.

## Constraints/indexes

Unique email/slug/source identity/order number/request keys/provider-invoice, composite memberships and discount/order redemption. Nonnegative prices and quantities; positive order quantities/refunds. FK references preserve history. Category/status, brand, active priority, extra category, customer/order-date and status/date indexes support grids/history. Cash collection has a partial unique index. Refer to SQL for exact types/defaults.
