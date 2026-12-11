# Export manifest

Source project: Mikyaj backend (read-only source code inspection).

Export type: Reusable generic Node.js/Express/PostgreSQL backend.

| Item | Included |
|---|---|
| Production secrets | NO |
| Production data | NO |
| Render/Netlify deployment configuration | NO |
| Frontend or branded assets | NO |
| Driver module | NO |
| Database schema/migrations | YES |
| Admin backend | YES |
| Public storefront API | YES |
| Customer auth/account/address/orders | YES |
| Offers/discounts/merchandising | YES |
| Payment provider abstraction | YES |
| MockPaymentProvider | YES |
| Optional MyFatoorah adapter | YES, remote certification not performed |
| Cloudinary adapter | YES, mocked media tests only |
| Tests | YES |

Real products/customers/orders/payments/refunds/admins copied: **0 each**. Credentials copied: **0**. Only optional, clearly fictional demo seed code is included. The database starts empty apart from migration bookkeeping and one reference counter.

API inventory: 93 endpoints in docs/ROUTE_INVENTORY.md and docs/routes.json. Schema: 29 tables including schema_migrations. Detailed limits and extension instructions are in README.md. This package excludes email delivery, OAuth, MFA, driver dispatch, geocoding, the source content/frontend/admin pages and platform deployment scripts.

Clean-install verification: see docs/VERIFICATION.md for the actual recorded result. No production network checks, writes, uploads, invoices or deployments were performed. **CLOUDINARY LIVE TEST NOT RUN.** Real payment gateway test not run; all payment integration tests use MockPaymentProvider.

Original source integrity and Git status are checked against the pre-export baseline. No source rollback/reset, Git staging, commit or push is performed. The final ZIP is delivered outside the original project as requested. node_modules, .env, test database folders, .work, Git metadata, logs, caches and coverage are excluded from the archive.

## Category-independent refresh — 2026-12-10

Created from the SHA-256 verified earlier standalone archive, not from production records or a live service. All new work is outside the original repository on D:. Removed built-in beauty recommendation pairings. Variants support named size/pack/model options with optional colour and optional Arabic translation. Added four real API portability tests using a fictional hardware category. The full suite now has 36 passing tests. See docs/VERIFICATION-2026-12-10.md for current evidence. Historical SOURCE_AUDIT/SOURCE_INTEGRITY and VERIFICATION.md describe the original export and are retained as provenance, not a new audit of the live site.
