# Diamond Milano admin redesign — private implementation

Implemented against `Diamond-Milano-Master-Coding-Prompt.md` and `Diamond-Milano-Admin-Audit.md` on 14 December 2026. The attached HTML supplied visual direction only. Its demonstration statistics are not used. This work has not been deployed and has not changed a live database.

## Preview

Start the isolated API with `node api/tests/evolix-preview-server.cjs` and the existing Next development preview on port 54960 with `RETAIL_API_ORIGIN=http://127.0.0.1:5195` and `NEXT_ISOLATED_TEST=true`.

Open `http://127.0.0.1:5195/__preview/admin?role=owner`. Other fixture roles are `super`, `catalogue` and `orders`. These loopback-only fixture entry points create legitimate sessions against an in-memory test database; they are not mounted by the production application. The preview is visibly labelled synthetic and resets when its API process restarts. It uses the actual catalogue identities and photographs plus clearly synthetic customers, visits, returns and orders.

## Reused system and compatibility

| Existing system | Treatment |
| --- | --- |
| Vanilla admin, Express/PostgreSQL, existing Next storefront | Incremental scripts, scoped styles and additive authorized routes; no framework/backend replacement. |
| `/admin` and role entry paths, `?view=` keys | Retained, including the 23 main destinations and My account. Inventory and role workspace are compatible additions. |
| Existing cookie authentication, CSRF, token revocation and four roles | Retained. Direct API permission checks remain authoritative. |
| Product and colour IDs, bilingual content, price/unknown/zero distinctions | Retained; quick edits check exact SKU, model revision, variant revision and observed physical quantity. |
| Full product editor, ordered gallery, A+, crops, bilingual specifications | Reused, with section navigation and searchable shared image selection. |
| Native category, brand, discount, content/banner, settings, staff and backup controllers | Retained within the new shell. The Content renderer is explicitly invoked without an unintended images-only argument. |
| WhatsApp checkout requests, manual settlement, invoice and delivery | Reused; no gateway and no automatic WhatsApp send. |
| Existing asset URLs | Stable. Existing images are not deleted or rewritten. |

Actual server roles are SUPER_ADMIN, ADMIN, CATALOG_MANAGER and ORDER_MANAGER. Owner business reporting is available to ADMIN/SUPER_ADMIN with Analytics permission. Order staff receive orders/customers/returns; catalogue staff receive products, listing health, categories, brands and images. System audit and backups remain Super Admin only. Staff do not receive aggregate financial dashboards. All retain My account.

## Interface and operations

- Grouped collapsible sidebar; sticky header with context, theme, locale, account, refresh, notifications and the existing sound preference; keyboard command search respects role capabilities.
- Responsive desktop/tablet/mobile, light/dark tokens, Arabic RTL, readable input direction, native focus-managed dialogs/drawers, loading/empty/error/retry states and reduced-motion support. Exact static localization does not translate user-entered data, model names, IDs or filenames.
- Orders have queue tabs, saved browser views, normalized phone/SKU search, creation-date and amount filters, collection/fulfillment filters, paging, safe bulk confirmation with individual outcomes, and a deep-linked exact-order drawer. List contacts are masked; authorized detail shows saved delivery information and line snapshots.
- New saved checkout requests alert authorized staff before WhatsApp is sent. Alerts use exact order IDs and session-scoped persisted deduplication across polling and refresh. Clicking an alert opens that order. Initial historical records are seeded silently.
- Mark Paid displays the final KWD amount and asks staff to verify funds. The existing deterministic payment write prevents duplicates. Paid unlocks Print invoice / Save PDF. Paid → Delivered needs no mandatory shipping step. Payment and delivery evidence remain separate. Stock changes once on delivery; invoice printing never delivers an order.
- Customers use exact saved account identities or individual guest orders. Shared contact text never merges identities. Profiles show real timelines and current agreed value with explicit scope, rather than claiming a complete historic lifetime collection ledger.
- Product/inventory tables provide filters, stable sorting, cross-page selection, guarded SKU edits and per-record bulk outcomes. Listing health states its limited completeness rules and retains inactive identities.
- The digital asset manager provides 36-image pages, grid/list, exact SKU/filename/alias/tag/type/folder/usage search, association drawers, metadata revisions, localized context alt text and per-file batch upload errors/retry. AI classification uses explicit metadata, not an inferred filename.
- New local/R2 storefront-admin uploads retain private original bytes and an optimized WebP. Protected original downloads require Images permission, validate the immutable key, byte count and SHA256, and are audited. Existing images may have no archived original. Cloudinary optimized uploads remain supported but original archival is explicitly unavailable for that adapter. Private originals and other media bytes need a separate object-storage backup.
- Returns reuse current item-quantity validation and status history. No automatic refund or restock is implied. Audit filtering covers actor/action/entity and inclusive Kuwait dates; exports are bounded, permission checked and audited without customer contact fields or private notes.

## Reporting definitions and evidence gaps

See [admin-reporting-contract.md](admin-reporting-contract.md) for exact API/date/money definitions and [admin-catalogue-workspace.md](admin-catalogue-workspace.md) for catalogue/storage contracts.

Reports distinguish gross placement snapshot value, current agreed value, explicit first-confirmation counts, and linked operator-attested manual collections. KWD sums use exact integer fils. Operator attestation does not claim bank or message verification. Legacy paid/fulfilled labels are preserved as evidence-incomplete unless corresponding records support a stronger label.

All date presets and custom ranges use verified Asia/Kuwait boundaries, UTC inclusive start/exclusive end, an equal prior interval and a partial-period indicator. Charts have keyboard/touch readings, companion tables, exact-cohort drill drawers and matching audited CSV. Unpriced records, zero, absent data and partial coverage are distinct.

The existing records cannot establish historical agreed value at first confirmation, a session-to-order funnel, source/UTM attribution, campaign spend/return, complete customer retention, exact-finish product views, independent courier proof or live infrastructure health. These remain explicitly unavailable. Current agreement totals are labelled as snapshots. There is no synthetic production metric, inferred migration/backfill or silent promotion of a legacy status into financial proof.

No destructive cleanup, new database schema or financial backfill is required. Catalogue import/duplication, campaign scheduling, courier integration, protected media deletion and unsupported analytics services are not presented as completed services. Existing supported operations remain available. The usage index is not complete deletion-safety evidence, so no media deletion action was introduced.

## Validation evidence

All automated writes were against isolated synthetic fixtures, with outbound WhatsApp blocked or never invoked.

Repeatable browser checks are `node tests/admin-redesign-orders.mjs`, `node tests/admin-redesign-routes.mjs`, `node tests/admin-redesign-analytics.mjs`, `node tests/admin-redesign-locale.mjs` and `node tests/admin-redesign-final.mjs` from the repository root. They require the isolated API/preview above; restart that disposable API before a fresh workflow run. The route matrix is deliberately paced to respect the existing rate limit. Do not substitute a production URL or remove the synthetic-environment guard.

| Check | Evidence |
| --- | --- |
| 135 route/role/layout checks: owner 96, Super Admin 26, catalogue 8, order staff 5; desktop/tablet/mobile, EN/AR, light/dark | `output/playwright/admin-redesign/routes/results.json`, `issues.json` (empty) |
| Legacy Settings, dynamic delivery/category/staff/product/CMS forms, value/filename preservation, LTR contacts and unsaved Back cancellation/discard | `output/playwright/admin-redesign/legacy-locale/result.json` |
| Final refreshed preview: 10 checks passed, including actual included scripts, inclusive audit dates, command-search exact SKU, mobile Arabic/dark CMS, and a real UI upload/original-download SHA256 match with unchanged WebP | `output/playwright/admin-redesign/final/result.json`; viewport screenshot `home-desktop.png` |
| Analytics API/chart/table/CSV parity, prior period and custom validation, keyboard drill, SKU editor and asset associations | `output/playwright/admin-redesign/analytics-catalogue/result.json` |
| Alert exact order; invoice 409 before/200 after payment; double-click one payment; direct Paid → Delivered; stock 100 → 100 → 98 → 98 on repeat; printing does not deliver | `output/playwright/admin-redesign/workflow/result.json` |
| Full API regression: 145 tests passed, zero failures; reporting, operations, catalogue, storage, stock, native contracts, permissions and CSRF | `npm test` from `api`; includes `admin-reporting.test.cjs`, `admin-operations.test.cjs`, `catalogue-workspace.test.cjs`, `media-originals.test.cjs` and existing suites |
| Authenticated private original upload/download, duplicates/rollback, integrity, role denial and no public original gateway | API media/R2 tests and `tests/cloudflare-worker.mjs` |
| Real PostgreSQL 18.4 backup/restore: actual custom dump and pg_restore into a fresh second database; all 33 public tables matched by row count and full-row hash | `output/admin-redesign/backup-restore-result.json`; repeat with `node api/scripts/rehearse-backup.cjs --run` |

The restore rehearsal covered database records, exact SKU/photo references, customer fields, payment, delivery, history and audit. It did not cover external asset bytes, secrets, production data volume, production restore permissions or operational recovery-time guarantees. Temporary dump, server and cluster were removed.

Local synthetic API measurements through the authenticated preview proxy used one warm-up plus ten samples: 30-day reporting median 68.35 ms / p95 77.14 ms; workspace summary 20.70 / 24.86 ms; 36-image library page 110.56 / 130.63 ms. The fixture had 20 orders and 358 images. These measurements establish a local check, not production latency or large-data capacity. Details: `output/playwright/admin-redesign/local-performance.json`.

## Rollout and rollback

This preview is separate from the previously published sitemap/robots/llms and admin logo/favicon release. Earlier private storefront, stock and checkout work remains present and must not be included accidentally in a scoped release.

For a future authorized rollout, release the static admin modules and explicit static allowlist together with the additive API routes/services. Deploy the protected original R2 gateway support before enabling new R2 admin uploads. Rehearse the reporting query budget and indexes at representative volume before a high-volume rollout. No production p95 is inferred from the small local fixture measurements.

`?admin-ui=classic` selects the preserved classic controllers. Removing the new script/style includes and new router mounts restores the previous presentation and read paths. Additional JSON asset metadata is ignored by old readers. Existing identifiers and URLs need no rollback migration. Archive objects should be retained when rolling back; disabling a UI is not permission to delete original media.
