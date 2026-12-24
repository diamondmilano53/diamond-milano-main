# Public storefront independent of Render startup

Public pages previously fetched the catalogue directly from Render during every
server render. A sleeping backend therefore prevented the entire storefront from
rendering. The reconnect screen handled recovery, but it did not make browsing
independent of the backend.

The storefront now reads the latest published public catalogue from its existing
Cloudflare R2 binding. The object has no expiry tied to a backend process and is
separate from customer, order and staff data. The homepage, collections, gallery,
exact-finish product pages, sitemap and llms.txt render on Cloudflare. Both public
catalogue endpoints also read that object. Images and the hero film retain their
existing Cloudflare delivery paths. No keep-alive requests or paid services were
introduced.

Render publishes the current public projection at startup and after successful
catalogue, content and stock mutations. Saves wait for publication before replying.
A publication uses a consistent database transaction, a serialized publisher,
monotonic revision metadata in store_settings and conditional R2 writes. Older
publications cannot overwrite newer ones. Unlisted watches and inactive finishes
are filtered/redacted; finish positions, SKU/native IDs, prices, quantities and
photograph associations remain unchanged. All existing public fields were checked
against the authoritative catalogue: 31 published models and 177 active finishes
at verification time. The additional database record is publication metadata;
business tables, authentication and order logic are unchanged.

If a publication fails after a committed operation, the operation is not repeated.
Pending state is durable, there are three bounded retries, and admin receives a
persistent notice with a separate authenticated, CSRF-protected retry action.
That action is permission checked, rate limited and audited. The last successfully
published storefront stays available while publication is pending. Out-of-band
database maintenance must call the publisher afterward, just as a CMS publish step.

Checkout/order creation, current-price validation and inventory checks continue
to use the existing backend and database. Public browsing never substitutes seed
prices or creates an order. Account and admin actions still need their backend.

The pinned watch section now sizes to its content instead of enforcing a stage
height shorter than its controls. Its existing scroll animation remains enabled;
the finish controls and scroll cue remain within the section background.

## Validation

- Published-object privacy, authenticated writes, safe retries and stale revision
  rejection; unchanged active finish identities, prices, stock and image bindings.
- Existing 10 catalogue/cache/checkout/stock regressions, plus four publication
  integration tests covering price edits, native unlist/restore, pending publication
  recovery, live order creation and one-time delivery stock deduction.
- A real local production Cloudflare Worker, with its backend pointed at a closed
  loopback port, returned complete 200 pages for home, collection, gallery and
  English/Arabic exact-SKU product pages. This was an isolated backend-unreachable
  test, not a forced outage of the production backend. Its checkout form stayed
  available; no order was submitted by that browser test.
- A new local publication immediately changed an exact SKU price and removed and
  restored an unlisted model without restarting the frontend or backend.
- Pinned controls were measured at 1920x1080, 1440x900 and 1024x768 while scrolling
  through and beyond the section. Arabic mobile and horizontal overflow checks,
  TypeScript, worker proxy/security tests and a production build were included.

## Release and rollback

Deploy the compatible Cloudflare reader/private publisher first; until seeded,
it retains the existing live API fallback. Publish a fresh catalogue using the
database-backed publisher, then release Render's automatic publication hooks.
Reconcile all public data afterward. Keep the published object private at
`private/storefront/catalogue-v1.json`; never delete it as an expendable cache.
Rolling the frontend back restores its former origin-reading behavior. Rolling
back the API removes automatic publication, so republish explicitly after any
catalogue maintenance until the publisher is restored.
