# Per-device sign-in reminder

Eligible order staff receive a small in-app reminder after the authenticated workspace loads. It offers **Enable order alerts** and **Not now**. No native permission dialog, service-worker registration or enrolment happens on login. Both the reminder and bell call the same existing enable routine; Notification.requestPermission is its first synchronous operation after the explicit click.

Dismissal is remembered on that browser; the bell remains available. Enrolled devices, blocked/unsupported browsers, catalogue-only and content-only roles receive no reminder. Native denial prevents enrolment and directs the user to browser settings in manual controls. The server still enforces roles, CSRF, device validation and revocation.

The isolated browser test signs in through the actual shared account form with disposable fixture accounts. It verifies accept/user activation/one enrolment, enrolled reload, Arabic mobile dismissal and reload, native denial, pre-blocked/unsupported browsers and both ineligible roles. All seven scenarios pass with no console errors. Product image requests are isolated from these tests to avoid exhausting the real rate limiter with fresh caches. Logins are paced; no production limiter is changed.

Browser permission and push subscription are simulated; the real localhost service worker and existing protected enrolment API are exercised. No test orders or notifications are created, no production staff device is enrolled, and actual Windows/phone sound remains unverified. No payment, checkout, stock or backend schema changes are included. Reverting this commit restores the bell-only UI while preserving all subscriptions and orders.
