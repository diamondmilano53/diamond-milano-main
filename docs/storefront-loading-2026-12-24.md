# Storefront loading and header contrast

The public image audit checked 400 active catalogue/gallery and card image URLs.
All returned 200 with an image content type; 120 were larger than 500 KB. The
gallery and product gallery were downloading full originals for small display
frames, and independent catalogue SQL reads also ran serially.

Display photos now use prebuilt responsive WebP versions of the exact original
file, matched by its URL/alias rather than its model name or colour. The 330
source photos totalled 153,077,758 bytes; their smallest display versions total
9,011,622 bytes (94.1% less). Pixel-similarity checks verified every source.
Originals and existing asset URLs remain available, including full-resolution
zoom. Unknown, uploaded and explicitly versioned URLs keep their existing source.

The gallery, product gallery and changing-watch scene choose an appropriate
display width. Below-fold detail artwork loads near the viewport. A failed
display image falls back once to the same original photo, including errors that
happen before hydration. Content-hashed previews can be cached immutably.

Independent catalogue reads run together within the existing connection pool.
The same query projections, anonymous cache lifetime, mutation invalidation and
fresh checkout/stock paths remain in place. There are no schema/data migrations,
payment changes, synthetic production orders or changes to prices/variant IDs.

Header hover, focus and open states follow the header's current foreground tone.
Dark gallery/hero foreground defaults are present before hydration, preventing
white text on a pale hover panel and dark text on the initial dark header.

## Validation

- 330 photo-source checks, with unknown/versioned URL preservation.
- 10 catalogue/cache/checkout/stock regression cases, including immediate
  unlisting, current checkout prices/stock and one-time delivery deductions.
- Cloudflare image routing, secure checkout proxy and immutable-image headers.
- TypeScript and production Cloudflare build.
- Private browser checks for desktop header hover, gallery original-image zoom,
  English/Arabic exact SKU pages, prices, RTL, mobile width, product zoom and a
  deliberately missing preview falling back to its correct original photo.
- On the same isolated preview, a simulated 1.6 Mbps / 150 ms connection loaded
  the first gallery photo fully in 29,498 ms when display requests served the
  full originals, and 1,881 ms with responsive photos. These are controlled photo
  loading measurements, not a production page-speed guarantee.

Render Free can still sleep after inactivity and take about a minute to wake.
This release does not change hosting plans or use keep-alive pings.
