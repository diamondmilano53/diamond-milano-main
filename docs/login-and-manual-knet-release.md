# Login recovery and staff-issued KNET release

## Scope and confirmed service

The owner authorized publishing the verified sign-in fix and checkout changes. When asked which payment services were actually ready, the owner confirmed **staff-issued KNET links only**. Consequently this release offers only that preference. New cash and card-on-delivery requests are rejected. Card-on-delivery remains in the earlier private two-option preview, awaiting confirmation of an approved card-only courier; it is not enabled by this release.

Staff review each request and manually send a KNET link exclusively through WhatsApp. The website creates no payment link, collects no card information and processes no payment. Requests remain unpaid until existing authorized staff verify funds using the current admin workflow.

## Sign-in investigation

The affected screen calls `POST /api/storefront/auth/login` from `web/src/components/account.tsx`. Its original request helper called `response.json()` without checking the response format. The Cloudflare proxy forwarded upstream bodies unchanged, including non-JSON hosting startup/error responses. Supplying an HTML 503 to the original local screen reproduced the exact error:

> Unexpected token '<', "<!doctype "... is not valid JSON

Production was healthy during inspection: anonymous session and database health were 200 JSON; fictional invalid credentials returned 401 JSON with “The username or password is incorrect.” No customer credentials were used or changed. The original production incident response was not available, so the hosting/cold-start explanation is a reproduced failure path, not a claim that an actual cold start was measured or its exact platform response recovered. Production was not suspended for testing.

The Worker now converts non-JSON hosting responses and network failures on the narrowly listed JSON account/login/order endpoints into a private, uncached JSON 503 with a retry hint. Valid responses, authentication statuses, cookies, Origin and request bodies remain intact. Other responses, including printable HTML invoices, keep their current behavior. The proxy sends each request once.

The account and checkout clients check response format and handle malformed/empty JSON safely. Sign-in distinguishes temporary connection failures from incorrect credentials, with English/Arabic feedback, a bounded 95-second request timeout and additional connection feedback after 12 seconds. Entered fields remain available for manual retry. There is no automatic credential or order POST replay, keep-alive service, new hosting plan or authentication rewrite. Backend sleep and genuine outages can still delay operations; public browsing remains on the existing independent published catalogue.

## Checkout and historical data

- Shared bilingual payment preference and messages: `web/src/data/checkout-payments.json`.
- Existing checkout form and delivery/payment copy updated in `checkout.tsx`, `checkout-payment.css` and `information.tsx`.
- Validator: `api/src/services/checkout-payment-preference.js`.
- Existing WhatsApp order service saves the approved preference in existing JSON order snapshots and returns its readable label. The database `payment_method` stays `WHATSAPP` so existing routing, admin, reporting and invoices retain their contract.
- Existing order drawer/classic fallback display the preference through narrow changes to `admin/evolix-operations.js` and `admin/admin.js`.
- Earlier clients without a selector default to the approved KNET preference only for **new** requests. Existing requests without a preference are not backfilled, and same-key retries cannot duplicate or silently change a saved preference. Historical COD records and settlement history are retained.
- No new schema migration, stock reset, catalogue mutation, paid record, notification enrollment, real test order or WhatsApp message is part of this release. Invoice and delivery-only one-time stock deduction logic are unchanged.

## Checks

- 18 isolated backend tests passed: approved preference, blocked cash/card, unpaid state, exact watch/price/photo/link, no gateway call, idempotency, historical records, account/profile security, paid-only invoices and delivery-only one-time stock deduction.
- Six API boundary/client parsing tests passed, covering valid authentication failures, HTML 200/502/503, connection errors, request/cookie preservation, unchanged invoice HTML and malformed JSON.
- Existing Cloudflare worker routing, media, authentication forwarding and translation checks passed.
- Four isolated login journeys passed: EN/AR at 390/1440 widths, simulated hosting failure, retained fields/manual retry, localized incorrect-password feedback, real fixture staff sign-in and fixture customer sign-in/reload. A subset of repeated wrong-password responses is intercepted to keep the multi-viewport test within the unchanged ten-attempt limiter.
- Four isolated checkout journeys passed: EN/AR at 390/1440 widths, KNET-only selection, light/dark readability, exact draft SKU/price/photo/link, Arabic validation error and same-key retry. WhatsApp navigation was intercepted locally; zero messages sent. Saved test requests remained pending in the staff view.
- TypeScript, scoped ESLint, JavaScript syntax and whitespace checks passed.

Evidence is in ignored private files: `var/login-original-reproduction.json`, `var/login-browser-report.json`, `var/payment-browser-report.json` and `output/playwright/`. The test database is in-memory PGlite with fictional accounts/orders.

## Release precautions and verification

Starting backend revision: `1f42a698ee919ee54d17e9be3a683a64e23bb95b`, Render deployment `dep-dcmeq9jl550s73c7vu90`. Observed Worker baseline: `31bb3da4-ba4b-4a3b-b71e-7a810141959f`. Prior deployment IDs and the public catalogue baseline (31 models, 177 active finishes) were saved privately before changes. No production credentials or customer exports belong in this document or Git.

Release login transport and KNET checkout in separate reviewable commits. Deploy the compatible backend first, then the frontend Worker using existing bindings and secrets. Compare public catalogue identities, exact photographs, prices and stock before/after; verify backend health and the actual public domain. Production smoke must not create an order, payment, account or message. Test an intercepted login error in the deployed client and a fictional invalid login against the real API, with successful fixture authentication covered locally. Retain the prior Worker/Render revisions for code rollback; no data rollback or migration is needed.

Final observed deployment IDs and live smoke results will be recorded separately after release. A build or Git push alone is not proof that the public domain is updated.
