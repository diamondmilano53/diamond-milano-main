# Private order-alert review

This branch is local review work based on published commit `1a37c2c`. It has not been pushed or deployed. The live store's checkout and notifications remain unchanged.

Open the synthetic owner preview at `http://127.0.0.1:5196/__preview/admin?role=owner` (frontend port 54961), then Notifications. Enable / Disable order alerts and Send test alert apply per enrolled browser. Other devices enrolled by the same staff account can be revoked. Product staff cannot enrol. Browser notification permission is requested only after pressing Enable.

The preview uses an in-memory database and a stub push-provider transport. Its native browser service worker, notification API, IndexedDB duplicate protection and authenticated order links are real. There are no production subscriptions or customer requests. The browser regression closes the merchant tab before delivering a synthetic push through Chrome DevTools; the resulting notification links to the exact isolated order. It also repeats the payload and checks that only one notification is present.

## Saved requests and durable delivery

Migration 009 adds PostgreSQL device subscriptions and an outbox with a unique request/device event identity. Enqueuing happens only for a newly saved WhatsApp order request. Same-key retries, editing the saved request, opening WhatsApp, recording payment and confirming delivery do not create another alert. A failed order transaction queues nothing. A failed outbox insert uses a savepoint so it cannot undo checkout.

The dispatcher runs after saving the response and on server startup. It uses database leases, bounded retries and stable notification IDs. Subscription expiry, device revocation, disabled staff, changed permissions and invalidated staff token versions prevent further delivery. Gone subscriptions are cleared. Outbox records survive process restarts, including uncertain provider responses; the browser deduplicates repeated event IDs. There are no periodic external keep-alive requests, new hosting services, payment gateways, Telegram or inbox integrations.

Push payloads contain only an event ID, event type, permitted admin route and order reference. Customer names, addresses, phone numbers, products, totals and WhatsApp message text are excluded. The View Orders destination requires normal authentication. Browser endpoints are restricted to the supported Google, Mozilla, Apple and Windows push hosts with HTTPS and validated browser keys. Keys/endpoints are not returned in device lists or audit details. Database subscriptions are sensitive operational records; use the existing database access controls and backups.

## Checkout delay and retry

Submitting feedback appears immediately and changes after 12 seconds if the server is starting. The request has a two-minute timeout. A random retry key (no address or phone) is retained in session storage for up to a day and cleared after confirmed success. An uncertain response keeps that key. The browser test delays the first real isolated request by 65 seconds, drops its response after saving, and retries with the same key before intercepting the unsent WhatsApp draft. No WhatsApp message is sent.

Only the production Render Free API exists in the connected account; there is no isolated hosted staging service. Render's cold start was **simulated, not measured after an actual idle period**. The [Render Free documentation](https://render.com/docs/free) describes service spin-down after inactivity. The simulation verifies the loading and retry behavior without creating a live order or adding paid hosting.

## Verification and limits

- Nine isolated push integration tests cover roles/CSRF, outbound target restrictions, one event per device, retries/edits/payment/delivery, failed saves, provider failure, revocation, expiry, test alerts, enqueue failures and lease recovery.
- Nine existing storefront/migration tests and sixteen profile/invoice/delivery/model-stock tests pass.
- Scoped frontend lint and TypeScript validation pass.
- Desktop/mobile browser controls, tab-closed notification, duplicate suppression, exact order route and delayed uncertain checkout retry are checked with synthetic data.

This is a functional browser test. **No actual Windows OS chime was heard and no locked phone was tested.** The push subscription/provider transport is synthetic in the automated test. A notification sound is requested (`silent:false`); [browser and device notification settings](https://developer.mozilla.org/en-US/docs/Web/API/Notification/silent) determine the audible result. Notifications cannot be guaranteed when the browser/OS has disabled them, the browser is fully stopped, or a device is offline. A notification already handed to the push provider can arrive after a subsequent revocation. Rotating VAPID keys requires device re-enrolment.

## Before production activation

1. Review this private preview and approve deployment separately.
2. Back up the existing PostgreSQL database and apply migration 009 using the supported migration path.
3. Generate one stable VAPID pair. Store `ORDER_PUSH_VAPID_PRIVATE_KEY` only in the backend's server secret settings, never Git, browser assets or Render disk. Set its public key and subject in backend settings too. Keep `ORDER_PUSH_ENABLED=false` until the checks below are ready.
4. Deploy the matching backend/admin assets together, confirm HTTPS and the `/admin/` worker scope, then activate the flag in the backend. No frontend measurement ID or payment settings are involved.
5. Enrol one authorized test device. Verify a generic test notification and audible chime on Windows and the actual locked phone under their normal sound settings. Check the authenticated View Orders link, logout/revocation and manual device disable.
6. Observe one business-approved request and same-key retry; reconcile one logical alert, the exact saved order and unchanged unpaid/paid/delivery rules. Verify an actual cold start only in isolated staging if one later exists. Do not manufacture a customer order or send an order message solely for testing.

For rollback, turn the backend flag off first. Existing orders, inventory, invoices and WhatsApp checkout continue to work; the added tables can remain for review/retention without destructive database rollback.
