# Storefront startup recovery

The reported public error was reproduced: the homepage and collection returned
HTTP 500 while Render was starting after idle. Render's logs showed image sync
and backend startup at 09:16 UTC. The first direct health check took 22.5 seconds,
then health, the live catalogue and all three checked storefront URLs returned
200. The database connection remained valid. A short warm-only check had missed
this startup case during the previous release.

The storefront now returns a small, framework-independent reconnect screen with
HTTP 503, Retry-After and no-store when public document rendering fails. It waits
for a valid current catalogue and reloads the same URL, preserving SKU parameters.
It never serves a seed catalogue or caches prices, stock, customer data or orders.
The React global error boundary uses the same recovery flow for navigation errors.

Recovery is bounded to 90 seconds, cancels when leaving the page, and prevents an
automatic reload loop if the origin catalogue works but page rendering still
fails. A manual retry and contact link remain available. English, Arabic RTL,
mobile layout and reduced motion are supported. The standalone document has a
nonce-based Content Security Policy and no analytics or external dependencies.
API and staff proxy routes, RSC/static responses and all non-GET requests retain
their original behavior. No order is created by recovery.

Validation includes worker routing/security regressions and browser simulations
of two transient failures followed by current catalogue recovery on English
desktop and Arabic mobile exact-SKU pages. The tests verify original URL, price,
no writes, reduced motion, a persistent outage stopping after the bounded period,
and reload-loop protection with usable manual retry. Production was not suspended
to simulate a cold start. The free hosting idle/wake delay itself is unchanged.
