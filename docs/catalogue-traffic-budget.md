# Catalogue database traffic and recovery

The anonymous storefront catalogue is shared in the API process for up to ten
minutes. Concurrent cache misses share one read. Both `/api/storefront/catalogue`
and its legacy JavaScript endpoint use the same snapshot. Browser and CDN cache
headers remain unchanged; authenticated responses are never shared.

Successful admin, catalogue, settings, stock, delivery and return mutations
invalidate that snapshot after the response completes. Failed writes do not.
An in-flight read from an older cache generation cannot overwrite the new
generation. Direct database scripts and writes from another process are bounded
by the ten-minute expiry; restart the API after an out-of-band catalogue import
if immediate visibility is required. Multiple API instances have separate caches.

Checkout and quotes continue to read the database. The existing transaction,
stock locks, current price checks, invoice snapshots and one-time delivery stock
deduction are unchanged. A browsing snapshot never authorizes an order.

Catalogue SQL selects the fields used by the existing output instead of entire
rows. Public image reads select display dimensions rather than private library
metadata. Staff image-library and editing reads retain their existing metadata.

Order alerts poll a role-protected ID/timestamp delta and a pending count instead
of every complete order and its images. Saved seen IDs and the timestamp boundary
keep alerts deduplicated. Full order details remain available on demand. The full
order-list implementation batches item reads instead of making one query per
order. Customer details are not included in alert deltas. Repeated focus and
visibility events reuse a recent browser catalogue refresh for sixty seconds.

## Budget target and measured scope

The requested target is 5 GB over forty days, approximately 125 MB/day in decimal
units. Neon's allowance is actually per billing month; its Usage page is the
authority for actual consumption.

In the disposable imported-catalogue test, one cold snapshot used eleven SQL
reads and approximately 301,408 bytes of JSON-serialized result rows. Fifty more
requests, including the legacy endpoint, used zero more SQL reads. A simulated
forty-day continuously busy process performed 144 scheduled snapshot loads per
day, independent of concurrent shopper count. At the synthetic row size this is
approximately 43.4 MB/day, or 1.74 GB over forty days, for scheduled catalogue reads.

These are synthetic application measurements, not Neon network-meter readings.
Protocol overhead, the current production catalogue size, admin edits, process
restarts, orders, reports, exports, authentication and other queries are additional.
This is not a forty-day guarantee or a hard spending/traffic cap. After recovery,
check actual daily Neon transfer against the 125 MB target before forecasting it.

## Release and recovery

No production database export, query benchmark or test order is required for this
change. All regression orders use a disposable PGlite memory database. Tests cover
coalescing, expiry, failure backoff, invalidation races, current checkout values,
unlisting, staff permissions, alert deduplication and delivery stock behavior.

Application caching cannot restore a Neon database already suspended for quota.
Restore access to the existing project or complete a verified migration preserving
the actual catalogue, staff and order records. Changing an account or connection
string alone does not migrate records. Only verify live database health, catalogue
cache reuse and one authorized read-only admin session after access is restored;
do not create live test orders or generate a live crawl of every finish.
