# Catalogue and asset workspace

This is an additive admin module. It registers `products`, `inventory`, `listing-count` and `images` in `window.DMAdminModules`. The boot bridge passes the captured legacy renderers as the second argument. Existing product creation, bilingual fields, SKU identity, gallery order, A+ images and crop controls continue through the existing product editor and save endpoint. The module adds anchored editor navigation and a searchable thumbnail chooser that dispatches the existing selector's input event.

`window.DMAdminCatalogue.enhanceMediaSelectors(parent)` can enhance existing product, taxonomy and content selects after those views render. It preserves either an image key or the existing `/media/<key>` value format. It never writes a product by itself.

## API and permission contracts

All new endpoints are mounted below `/api/storefront/admin/control/catalogue-workspace`. Existing authenticated owner sessions, same-origin write checks and CSRF validation remain in force. `products` capability permits catalogue reads and SKU/model updates; `images` capability permits library reads and metadata writes. Order-only staff cannot access these APIs.

| Method and relative path | Contract |
| --- | --- |
| `GET /` | Canonical catalogue and native model/variant timestamps from one repeatable-read snapshot. Timestamps retain database microseconds. |
| `PATCH /models/:id/skus/:variant` | Exact SKU; nullable physical `quantity` and `price`; boolean `active`; required reason; expected model timestamp, variant timestamp and observed physical quantity. |
| `PATCH /models/:id` | Guarded model listing or model availability control, expected native timestamp and required reason. Physical quantities and colour listing states remain unchanged. |
| `GET /assets` | Server filters for filename/alias/tag/SKU, asset type, usage and persisted collection. Bounded `limit`/`offset`, maximum 72 thumbnails per response. |
| `PATCH /assets/:key` | Persist alias, collection, tags, explicit asset type and context-specific English/Arabic description metadata with a metadata revision check. |

Quick SKU changes lock the model before the variant, use the existing storefront advisory lock and record an audit event inside the same transaction. Only the selected SKU quantity, effective quote price and listing status change. Parent quote defaults are recalculated; SKU/native IDs, images, presentation, gallery ordering, A+ and other colours remain intact. Existing delivery logic remains the inventory event. The extra observed-quantity guard catches delivery deductions that currently do not update `updated_at`.

Unknown stock is `null`; tracked zero is `0`. Quote-only price is `null`; a priced zero remains `0.000`. Model availability can still block a colour with recorded stock, and the UI explicitly identifies that control. Bulk model changes show the selected models and effects first, apply each guarded command separately and show partial failures without automatic retries.

## Assets and storage

Metadata uses the existing `storefront_media.metadata.adminWorkspace` JSON object. No migration, file move or URL rewrite is required. Existing `sourceName`, dimensions, detail crops and original URL fields are preserved. Tags and collection names persist on the server. Native-only images without a storefront media row stay read-only rather than receiving a fabricated metadata record.

The usage index includes canonical active and inactive galleries, A+, wrist photos, model/editorial references, home settings, categories, brands, native product/variant image URLs and historical order-image URL counts. It exposes no customer identity. “No indexed association” is a bounded index result, not proof that deletion is safe. The workspace provides no media deletion action and does not weaken the existing deletion guard.

Batch upload reuses the existing uploader, validates each JPEG/PNG/WebP file at up to 4 MB and provides per-file retry. The existing service stores its optimized image and does not archive source bytes. The UI states this limitation; operators must retain source originals separately. AI styling is explicitly classified editorial metadata and does not replace product photographs.

Context alt descriptions are saved library metadata. They do not silently replace current storefront caption or crop contracts. Existing product/content editors retain ownership of storefront presentation.

## Filtering, saved views and accessibility

Tables use canonical model/colour relationships, configured low-stock thresholds, category/brand/listing/stock/completeness filters, stable sorts and explicit pagination. Product selections persist across table pages within the workspace and are labelled accordingly. Saved views are scoped to account and workspace on the current browser; the UI states that scope. Catalogue query parameters use the `catalog-` prefix and contain no customer information.

The common shell supplies native dialog focus containment, close/return-focus behavior, dark tokens and RTL. The asset picker handles Escape even while its native search input contains text. Thumbnails have fixed dimensions, lazy loading and bounded pages. Library search is debounced and superseded requests are cancelled. Main new workspace labels are available in English and Arabic; canonical bilingual editor content remains intact.

## Verification and rollback

- `node --test --test-concurrency=1 tests/catalogue-workspace.test.cjs tests/storefront-control.test.cjs` from `api`: 15 passing isolated PGlite tests. Coverage includes 28 models, 172 active and two inactive colour identities, null versus zero, stale timestamps/physical counts, validation rollback, media/identity preservation, usage paging, metadata persistence and direct API role/CSRF denial.
- `node var/admin-catalogue-browser.mjs`: synthetic local API browser fixture using the real legacy controllers, shell and new module. Covers pagination, cross-page selection, saved views, legacy editor and gallery order, searchable picker, SKU update payload/stale state, 36-image pages, real SKU associations, metadata editor, partial batch upload/retry, mobile overflow and actual Arabic dark/RTL. All external requests are blocked; writes are fixture-only.
- Screenshots and repeatable results are in `output/playwright/admin-redesign/`. `var/measure-admin-catalogue.cjs` records warm local service timings against the isolated 28-model/358-asset fixture. These measurements are not a production load claim.

Rollback removes the new module/style includes and catalogue-workspace route mount, then uses the captured legacy renderers. Existing record IDs, image URLs and product save contracts require no rollback migration. `adminWorkspace` labels can remain in JSON metadata; legacy readers ignore that optional object. No public deployment or live database mutation is part of this change.
# Private source-original storage

New uploads through the storefront admin image uploader retain their decoder-verified original JPEG, PNG or WebP bytes when the configured media provider is `local` or `r2`. Public product images keep the existing optimized WebP URL. This does not reconstruct originals for previously uploaded or imported images, and a repeated upload of an already indexed optimized URL retains the first indexed source record.

Local originals live in the non-public `originals` subdirectory of the configured media data directory. R2 originals use `private/media-originals/<64 hex>.<jpeg|png|webp>` object keys. The Worker exposes these keys only to the shared-secret media service; its public image mapper never maps this prefix. Downloading through `/api/storefront/admin/control/catalogue-workspace/assets/:key/original` additionally requires a current authorized admin session with Images permission. Downloads are attachments with private/no-store and nosniff headers. Reference format, provider, length and SHA256 are checked before returning bytes. Storage keys are omitted from catalogue/library JSON.

The source archive reference is held in existing `storefront_media.metadata.originalArchive`; normal DAM edits preserve it. New image and library indexing share one DB transaction. Failure rolls back the index and removes newly written objects; duplicate optimization does not replace the first original and discards its unused new source. No schema migration is needed. Metadata and bytes should both be covered by the business's media backup/retention policy; a database backup alone does not include object storage files.

Cloudinary and mock providers continue to accept optimized uploads but explicitly report source archival as unsupported. Keep their source originals separately. This implementation neither makes an unauthenticated Cloudinary raw asset nor claims an optimized file is an original. No photo is classified as a genuine camera photograph by its filename. Imported metadata with explicit `kind: styling` is shown as AI styling unless staff have supplied a more specific DAM type.

Validation: `api/tests/media-originals.test.cjs` covers byte-exact authorized download, RBAC, public-path denial, immutable deduplication, malformed/oversized/false-MIME files, orphan cleanup on an injected transaction failure, invalid references and integrity failures, plus explicit unsupported-provider state. R2 provider and Worker tests cover exact private-key patterns, gateway authentication and size limits.
