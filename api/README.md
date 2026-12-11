# Reusable e-commerce backend

Start with [START_HERE.md](START_HERE.md) to connect a different store safely.

Standalone Node.js/Express/PostgreSQL API extracted into a separate, generic package. No frontend, original catalogue, production database records, credentials or deployment configuration are bundled. It works with vanilla JavaScript, React, Next.js or a mobile client.

## Requirements

Node.js 22 or newer (validated with Node 24), npm and a dedicated PostgreSQL 15+ database. PostgreSQL is the production database. Tests automatically use isolated in-memory PostgreSQL through PGlite, a development dependency. Do not point any command at another store's database.

## Install and configure

```sh
unzip reusable-ecommerce-backend.zip
cd reusable-ecommerce-backend
npm install
cp .env.example .env
createdb ecommerce_dev
```

On Windows PowerShell use `Expand-Archive` and `Copy-Item .env.example .env`. Create a dedicated database role with access only to the new database. Set DATABASE_URL to that database's PostgreSQL connection string in `.env`; no database URL is supplied. The loader reads only this package's exact `.env` path. ECOMMERCE_CONFIG_ACK=true confirms you have configured this independent project. It never searches parent folders for configuration.

Generate three independent secrets, one for each JWT audience and guest tracking:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Run that command three times and set ADMIN_JWT_SECRET, CUSTOMER_JWT_SECRET and ORDER_TRACKING_SECRET. Set FRONTEND_URL/ALLOWED_ORIGINS to exact frontend origins (comma-separated, no wildcard or trailing slash). The sample origin is http://localhost:5173. Choose STORE_NAME, STORE_COUNTRY, STORE_CURRENCY, CURRENCY_DECIMALS (0–3), STORE_LOCALE, ORDER_PREFIX and ORDER_DIGITS **before creating orders**. Default example currency is KWD with three decimals, but USD/2 or another ISO code/precision needs no code edits. Do not change currency once you have financial records; use a separate store database instead.

For the default development payment workflow keep PAYMENT_PROVIDER=mock and PAYMENT_MODE=test. No real gateway credentials are needed. MEDIA_PROVIDER=cloudinary is the default storage adapter; uploads return 503 until you configure your own account credentials. Set MEDIA_PROVIDER=mock for isolated local demos: it returns synthetic example.invalid URLs and stores no real external image. Mock media/payment providers are forbidden in production.

```sh
npm run migrate
npm run migrate:status
npm run create-admin
npm run dev
```

The first-admin script prompts for name, email and a hidden nonblank password (any length; spaces are preserved). It only bootstraps an empty admin table. No shared default password exists. For this store, `npm run provision-admins` creates the two main administrators and saves generated initial passwords privately in `../var/admin-access.txt`. ADMIN_SETUP_PASSWORD can supply an explicitly chosen password to this script; keep it out of version control and unset it afterward. Migrations have recorded checksums and run transactionally. They create empty business tables plus one reference counter, not a catalogue.

Health: GET http://localhost:3000/api/health → `{ok:true,service:"ecommerce-backend",database:"connected"}`. The server binds to HOST (default loopback); change HOST deliberately when running on a server.

## Optional demo and testing

```sh
npm run seed:demo
npm test
npm run test:security
```

The optional seed creates two plainly labelled DEMO categories, two DEMO brands and five fictional DEMO products. It creates no accounts, orders, payments or real image assets. It is disabled in production and is idempotent. Tests set NODE_ENV=test and their own random secrets, database, mock media and payment adapters; they ignore `.env` and never connect to external PostgreSQL or payment/media services. PGlite implements PostgreSQL SQL locally and serializes test transactions; production pg uses actual row/advisory locking.

The shipped verification report distinguishes embedded PostgreSQL tests from live gateway/storage certification. **CLOUDINARY LIVE TEST NOT RUN.** The optional MyFatoorah adapter was not called remotely.

## Authentication and frontend connection

See [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md). Admin login returns an HS256 JWT, issuer ecommerce-backend, audience ecommerce-admin. Every protected route verifies the JWT and active database account/session version. Admin/customer secrets are distinct. SUPER_ADMIN/ADMIN can use all routes; CATALOG_MANAGER and ORDER_MANAGER have server-enforced restricted modules. Logout invalidates prior tokens by incrementing the account's token_version. Customer auth uses its own audience, a Bearer JWT or HttpOnly cookie. Cookie writes require an allowed Origin; production cookies are Secure. For cross-site HTTPS set COOKIE_SAME_SITE=none intentionally.

Keep admin tokens in memory, not localStorage. Customer web clients should prefer HttpOnly cookies; returned Bearer tokens are available for mobile apps. Treat guest X-Order-Token as a secret capability. An order number alone cannot reveal an order. This starter does not implement MFA, OAuth, email verification, password recovery or an email transport; add them before a deployment that requires them. No claim of a complete independent penetration test is made.

## Catalogue and media

Upload JPEG/PNG/WebP through POST /api/admin/images as a base64 data URI. The API validates declared MIME against decoded format, limits input to 4 MB and 40 million pixels, rejects animation, strips metadata through re-encoding and makes WebP up to 1600 px. Cloudinary uses a new configured folder/UUID and no frontend watermark files. Use returned URLs in product images, categories, brands or variants; dimensions/alt/order are returned by catalogue APIs. There is no local image archive dependency or remote URL download endpoint.

Product create/update accepts English and/or Arabic names/descriptions/directions/SEO, optional SKU/barcode, primary and additional categories, stock, priority and image metadata. Variants can represent sizes, pack options, model options or colours; colour and Arabic translation are optional. All variants currently share the parent product price. Recommendations follow current/purchased categories and admin priorities without a built-in beauty category map. The compatibility status INACTIVE means UNLISTED; API accepts UNLISTED and exposes INACTIVE. Out-of-stock stays visible; unlisted/archived products do not. Product delete in bulk is soft deletion; archive/restore retain order references. Explicit orphan cleanup uses DELETE /api/admin/media/:id, which refuses referenced assets. Replacing images does not automatically delete previous provider resources: retain them until you deliberately perform orphan cleanup.

Product descriptions are text/rich-content data, not trusted browser HTML. Frontends must render with textContent or sanitize through a maintained HTML sanitizer before using innerHTML. Escape all names, image alt and user-provided values. The API never renders storefront HTML.

## Pricing, checkout and fulfilment

POST /api/cart/quote previews the same server-side price calculation used at checkout. Frontend submits IDs/quantities/variant selection only. The database determines prices, best scheduled percentage offer, controlled discount combinations, delivery and optional tax. Integer configured minor units are used. Discounts include fixed amounts, percentages, codes, automatic, buy-X-get-Y and shipping with redemption limits. Products with an offer are excluded from extra product-class discounts; order/shipping combinations follow explicit combines flags.

Delivery has configurable fee, free_threshold, area overrides, require_area_match and estimated min/max days. A zero free_threshold disables threshold-based free delivery. Required generic address fields are area, street and building; region/country/postal code and compatibility governorate/block are supported. No country-specific phone or postal directory is forced. Area overrides match configured names; this starter does not geocode or calculate distances.

Checkout locks products/variants and discount usage, reserves tracked inventory, snapshots product names/shades/prices, fingerprints the request and uses a unique idempotencyKey. Retry the same unchanged request with the same key. Changed details under the same key return 409. The server returns the order number and a private tracking token. Save both. Customers authenticated during checkout see the order in their account. Existing guest orders are not automatically attached to accounts.

Payments are financial truth in payments.status; orders.status is fulfilment truth. No PAID fulfilment status exists. Successful verified online payment can confirm a pending order. Admin status transitions preserve history. Cancellation restores reserved stock once and releases discount usage; it never silently issues a refund. Failed/uncertain online payment leaves fulfilment pending until verified or cancelled; no background expiration worker is bundled. Fulfilment and refunds must be handled explicitly.

## Payments, returns and refunds

PaymentProvider exposes createPayment/getPaymentStatus/verifyWebhook/refund/healthCheck. The mock persists synthetic provider state; an authenticated admin uses POST /api/admin/payments/mock/:invoice to simulate success/failure. The mock redirect URL is only instructional, not a payment page. For real payments implement a storefront redirect/result screen and configure PAYMENT_SUCCESS_URL/PAYMENT_FAILURE_URL.

MyFatoorah is an optional installed adapter. Select PAYMENT_PROVIDER=myfatoorah and configure your own API key, webhook secret, mode, HTTPS callback URLs and an approved official API base. Configuration is environment-only; keys are never returned through settings. Before accepting live payments, certify currency fields/webhook version/refund behavior using your own provider sandbox, then configure its production endpoint and credentials. Its local signature validation is based on the inspected source versions, not a live certification. Unrecognized events fail closed.

Payment verification refetches the invoice server-side, verifies amount, currency and order reference, locks both ledgers and cannot regress SUCCESS. Webhooks require a verified signature before writes. Idempotent refund requests reserve the refundable balance before calling the adapter. Pending and UNKNOWN amounts reserve balance to prevent over-refunds; unknown outcomes are never automatically retried. Inspect/reconcile them with the provider, then implement a verified adapter-specific refund reconciliation command if needed. The optional real adapter returns PENDING and signed supported refund updates may complete it. COD uses a distinct cash collection/refund ledger and no online provider calls.

Delivered orders support partial returns, reason, private evidence and admin transitions. A return request does not issue a refund or restock inventory automatically; record those decisions separately. Full received returns mark RETURNED; partial returns retain fulfilment state.

## Store settings, reports and production

GET /api/settings exposes allowlisted public business settings. Admin PATCH /api/admin/settings updates validated non-secret values; currency/provider/order prefix are environment configuration. Secrets are never accepted by that API. Dashboard/report values come from PostgreSQL. Online collections, COD cash collected and refunds are reported separately; order value is not falsely labelled paid revenue. Report days use database timezone; configure PostgreSQL timezone for your store. No browser-based fake analytics are included.

```sh
# Configure a NEW project's production database, secrets, origin, media and real gateway first.
npm ci --omit=dev
npm run migrate
npm start
```

Use HTTPS and a reverse proxy. Configure TRUST_PROXY only for the known number of trusted proxy hops. No deployment platform is assumed or bundled. Authentication/tracking use an in-process rate limiter; add a shared limiter such as Redis before multiple instances. Add operational backups, monitoring, recovery and provider reconciliation appropriate to the new project. PostgreSQL application authorization is used; RLS is not bundled because this is a dedicated single-store backend, not a multi-tenant database.

To add a gateway, subclass PaymentProvider, add a server-side registered factory entry, validate explicit environment configuration and write mocked adapter/amount/signature/idempotency/refund tests. Never accept uploaded JS/plugins or frontend secret keys. To add storage, implement MediaProvider and register its upload/delete/transform behavior without frontend file dependencies.

## Safely resetting a local demo database

Stop this standalone server, verify the connection points at your disposable local ecommerce_dev database, then delete/recreate **only that disposable database** using your PostgreSQL tools and rerun migrate/create-admin. No destructive reset script is shipped. Never apply reset commands to an existing shop database. For a disposable PGlite test folder, stop every process using it and remove only that known temporary folder.

## References

- [API_REFERENCE.md](API_REFERENCE.md): every public/customer/checkout/payment route.
- [ADMIN_API_REFERENCE.md](ADMIN_API_REFERENCE.md): every admin route, requests, responses and errors.
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md): tables, statuses, snapshots and constraints.
- [EXPORT_MANIFEST.md](EXPORT_MANIFEST.md): inclusion/exclusion and verification evidence.
- [docs/SOURCE_AUDIT.md](docs/SOURCE_AUDIT.md): read-only source inspection and extraction decisions.
- [docs/ROUTE_INVENTORY.md](docs/ROUTE_INVENTORY.md): complete grouped inventory.
