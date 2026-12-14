# Admin reporting contracts

These additions are private and read existing records. Existing overview, traffic, order status, payment, stock and invoice contracts are preserved. No gateway, financial backfill or analytics events were introduced.

## Routes and permissions

| GET route under `/api/storefront/admin/control` | Scope |
| --- | --- |
| `/workspace-summary` | Authenticated role capabilities; order staff receive queue counts, catalogue staff receive catalogue health, administrators receive both. Staff receive no aggregate money. Super Admin additionally receives actual audit counts and last backup creation time, clearly distinguished from a verified restore. |
| `/reporting` | ADMIN or SUPER_ADMIN with existing Analytics permission. |
| `/reporting.csv` | Same financial permission; generates the same date-filtered series or product data and records `report.export`. No personal data or private notes. |
| `/order-history/:number` | Existing Orders permission, including ORDER_MANAGER. Safe recorded status, actor and time plus case-level payment evidence. CATALOG_MANAGER is denied. |

All responses use private/no-store caching. Existing outer authentication, CSRF and session revocation remain in place. CSV uses fixed columns, quoted cells, formula-prefix protection, a bounded range and an allowlisted `report=series|products` value.

## Dates

`range=today|yesterday|last7|last30|last90|month|year|custom`. Custom uses `start=YYYY-MM-DD&end=YYYY-MM-DD`; the UI end date is inclusive. Responses expose UTC inclusive `start` and exclusive `end`, the selected local dates, `timezone: Asia/Kuwait`, and `partial`.

This Kuwait store uses UTC+03, verified against installed IANA timezone data at the boundary. Current-day ranges end at the request clock. Prior comparison shifts by the same number of calendar days and preserves elapsed local time for partial periods. It is an explicitly dated previous equal-length span, not an assumed same-month comparison. Custom ranges are at most 366 days and cannot end after today.

## Money and event definitions

Money returns `{amount: "1.001", fils: "1001", currency: "KWD"}`. Calculations parse native decimal strings into BigInt fils. Sums never use floating point. Current agreed AOV rounds to the nearest fil, half up. Other currencies are counted separately and never added to KWD values.

- **Placed** counts distinct WhatsApp orders by creation. Known placement value uses captured `subtotal` only when `pricing_pending=false`. Zero is a valid known amount. Cancelled and redacted customer records remain in gross placement totals.
- **Current agreements** is a separate creation-cohort snapshot: non-cancelled confirmed/awaiting-payment/paid/fulfilled orders with current `quoted_total`. It is not historical confirmation revenue.
- **Confirmations** counts each order's earliest explicit `CONFIRMED` history record with an administrator actor. Repeat confirmations count once. The schema has no agreed-amount snapshot on that event, so historical confirmation value and AOV are unavailable. Paid or fulfilled labels are not substituted for an explicit confirmation event.
- **Manual collections** counts successful WhatsApp payment records only when deterministic `manual-<order ID>` reference and manual confirmation source match a PAID history record and `whatsapp.request.update` audit for the same order, actor and transaction timestamp. Current write-service inspection verified all three are created in one transaction. This is an auditable operator attestation, not bank, receipt or WhatsApp-message verification. Paid labels and unlinked ledger rows remain excluded and make coverage partial. Values are gross: no audited manual reversal ledger exists, so no reversal or cancellation is silently netted.
- **Cancellations** counts distinct orders at their first recorded cancellation event. **Returns** distinguishes case count, affected-order count and returned-item quantity from actual return records.
- **Products** uses immutable order lines and independent creation/explicit-confirmation cohorts. Known line values are line snapshots, not allocated agreed totals or profit. Exact finish product-view events are unavailable.

No report contains customer names, phone numbers, addresses, emails, free return reasons, private notes, tokens or credentials. Financial drilldowns retain stable order IDs and indicate redacted records. Per-case history returns fixed descriptions rather than raw free-text reasons.

## Coverage and unavailable metrics

Actual `storefront_visits` provide page views, per-path counts and distinct ephemeral anonymous session IDs. Sessions are not persistent people. Capture is optional, DNT/GPC are omitted, enabled intervals are not fully persisted, and raw visits have a 90-day retention policy. Consequently traffic coverage is partial even when recorded counts are zero; completely absent disabled tracking is unavailable.

Funnel conversion, source/UTM attribution, spend/marketing return, exact finish views and complete customer retention cohorts are explicitly unavailable. Existing client-side analytics events are not a persisted server-side order attribution system. Historical fulfilled labels are preserved without claiming independent courier or delivery proof.

Inventory is a current snapshot. Unknown quantity is distinct from zero; low uses each native parent threshold. Quantity buckets and availability blocks are separate. Completeness states its limited rules: quantity, known price, assigned image and bilingual finish names. It does not certify unknown technical specifications or launch readiness.

## Query and rollout boundaries

Reporting reads within a repeatable-read, read-only transaction. Interactive event cohorts are limited to 20,000 rows per family and 200,000 line items; larger ranges return a clear range error rather than silently truncating totals. Drilldown previews stop at 100 rows with total/truncation metadata. Existing source indexes cover order status/date and visit time; targeted history/payment/audit indexes should be rehearsed before a high-volume rollout. No staging p95 claim is made from small fixture timings.

Remove the new reporting router mount to disable this read path without affecting existing workflows. No migration or destructive cleanup is required. Tests cover local midnight/exclusive boundaries, equal comparisons, exact fils, cancellation, redacted financial records, legacy paid labels, linked and unlinked evidence, real optional traffic, formula-safe exports, data parity and role denial. No production data, real orders, messages or exports were used.
