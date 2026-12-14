# Admin redesign release — 14 December 2026

The user approved publishing the reviewed admin preview on 14 December 2026. This release contains the incremental admin shell, workspaces, reporting, asset manager and required manual-order/storage services. Existing storefront components and unrelated private feature work are excluded.

## Release checks

- Full private API regression: 145 passing tests. The inventory initializer is deliberately excluded from this release; it is not a startup action and no live quantity reset is authorized by this deployment.
- 135 role/route/layout checks, English/Arabic, light/dark, 390/768/1440 widths.
- Final 10-check refreshed browser smoke, including a byte-identical protected original image download and unchanged optimized WebP.
- Four additional order-parity checks: Awaiting payment is an explicit confirmed-order action without collection or stock changes; owner/Super Admin customer-detail redaction requires confirmation and retains financial snapshots/history; order staff are denied.
- Isolated paid/invoice/delivery flow: stock remains unchanged at request/payment and deducts once at delivery; retry and invoice printing do not deduct again.
- Real isolated PostgreSQL backup/restore matched all 33 public tables. Media bytes and secrets require separate backups.

The committed preview and restore helpers seed quantities only inside their guarded disposable test databases. They do not import or ship the separate production inventory initializer.

## Deployment order and live validation

Deploy the protected originals gateway in the Cloudflare Worker first, then the backend/admin release. Preserve the existing Worker environment and R2 binding. No database migration, catalogue backfill, price update, stock baseline application or real order is required.

Verify the exact served admin script/style hashes, authenticated role/reporting routes, retained CMS fields, Arabic/dark mobile layout and anonymous denial. Compare public catalogue model/SKU/variant IDs, prices, stock and image references before/after. Do not create a real order, mark a real payment/delivery, redact a real customer, send WhatsApp or download production customer exports for smoke testing.

## Rollback

The classic admin presentation remains available with `?admin-ui=classic`. Revert the scoped admin/API release to restore previous behavior. Keep the backwards-compatible protected originals gateway and archived originals; do not delete source bytes on rollback. Existing record IDs, URLs, authentication and permissions remain unchanged. See `admin-redesign-preview.md` for contracts, coverage limits and isolated test commands.
