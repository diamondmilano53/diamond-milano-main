# Staff storefront editor

The authenticated entry is `/api/storefront/admin/editor`, also linked from the admin's Storefront group. It deliberately uses the existing staff-cookie path; a public URL parameter cannot grant access. Guest HTML and data requests return 401. Both responses are private, no-store and noindex. The normal public catalogue never includes unlisted or archived models, including after an authenticated editor read.

The grid uses the existing catalogue, exact finish photographs, prices and physical quantities. Add watch and Edit open the existing guided form; the selected colour is retained. Existing inactive colours can retain an unresolved audience without blocking an edit to a listed colour. They stay inactive. Existing identity, stale stock/revision and CSRF guards remain in use.

Catalogue staff can edit, list, unlist, archive and restore models. Content staff can preview/publish banner placements and use the existing image library/upload controls, but cannot edit catalogue records or native product-image associations. Order-only staff cannot access this editor. Administrators retain their existing permissions. Migration 010 adds CONTENT_MANAGER without changing any existing user. New content-role accounts still require the existing owner/current-password confirmation.

Archive uses the native ARCHIVED status. It does not delete variants, images, quantities, prices or order history. Restore returns a model as unlisted; staff must explicitly list it again. A stale full product edit cannot bypass archive. All mutations use existing audit history and CSRF checks. Model visibility is separate from each colour's listing and physical stock.

Banner controls reuse storefront_content and the image library. Selections preview before a confirmation to publish. Content writes support a row-locked revision comparison; old admin clients can keep using the existing API contract. The featured banner setting now drives its existing homepage placement. Blank selections retain the video hero and blue editorial artwork. Production settings were inspected as blank before release; no sample placement was published.

## Verification

- Six isolated editor API tests cover guest/role denial, private caches, public hidden-record isolation, exact SKU edits, CSRF/stale revisions, archive/restore, retained order history and banner publishing.
- Existing staff, security, catalogue workspace, storefront/control, push and delivery-stock suites were run: 66 tests. The only initial failure was the staff tab list's old expectation; the updated staff/editor suites pass all 15 tests. All other 51 checks passed on the first run.
- Browser acceptance uses only an ephemeral database and synthetic sessions: desktop English; mobile Arabic RTL; catalogue-only/content-only controls; guided exact SKU save; Add watch/cancel; inactive JustDate preservation; archive/restore/relist; banner preview, publish, storefront rendering and restore; image-library reuse; guest denial. No browser console errors or horizontal overflow. Desktop grid width is checked, not only overflow.
- JavaScript syntax, TypeScript and scoped homepage lint pass. Release build is required before publication.

For live verification, sign in and inspect the editor without saving or creating products, staff or banners. Reconcile the public catalogue, prices, stock and photography against the pre-release snapshot. Retain the pre-maintenance database backup. To roll back, revert this release's application commit; migration 010 can remain without changing existing users. Do not drop the content role constraint while a content-role user exists, or reset stock/orders during rollback.
