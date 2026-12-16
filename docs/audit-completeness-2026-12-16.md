# Diamond Milano search and answer-readiness follow-up

This release preserves catalogue records, exact-SKU URLs, stock, prices and WhatsApp ordering. It changes public content, semantics, schema, image delivery aliases and discovery only. No backend deploy or database migration is needed.

## Implemented

- Owner-confirmed daily 24-hour shop opening, visible in both languages and reflected in Store/Organization data and llms.txt. Delivery timing remains separately arranged; no 24-hour delivery promise.
- Website first-public date 11 December 2026, distinct from editorial publication dates. No invented coordinates: a reliable unique Maps pin for Shop No. 21 could not be verified.
- Six concise bilingual shopping answers generated from one source for visible copy and FAQ schema. Prices come only from active, published, in-stock, positively priced finishes. No guessed specifications or manufacturer relationship.
- Clear exact-finish selection and order-request steps, definitions of SKU/KWD/order request, and a small comparison linked to three actual finishes at their current prices.
- Genuine root breadcrumb, section jump links, explicit landmarks, labelled newsletter consent, and clearer English language-switch text.
- Word counts computed from actual guide text, ordered guide list, and speakable selectors pointing to visible concise prose. These are Schema.org annotations, not a promise of Google rich results or voice placement.
- Stable sitemap link in the document head, current home modification date, and a crisp 180px touch icon made from the existing official monogram.
- Verified `/media/<id>.webp` aliases resolve to the same image objects as historical `/media/<id>` URLs. The catalogue IDs, original photo files and backend records remain intact. Unknown/new uploads are not rewritten.
- Exact gift banner resized into 450px/900px WebP copies, about 31KB/89KB versus the 1.1MB original. Originals retained.
- Ordinary labelled public search form and optional read-only WebMCP search using Chrome's maintained React hook. Only public name, finish, SKU, KWD price and relative product link are returned. No order, payment, customer, admin or cart tool exists. Unsupported browsers retain ordinary search.

## Validation

- Production TypeScript/Next build and Cloudflare bundle.
- Unit coverage of all generated image aliases, unrecognised paths, unchanged product records, hidden-product exclusion, search bounds, owner-confirmed business facts and bilingual schema.
- 346 exact-finish pages (173 current active finishes), 29 model journals and 10 bilingual guides: status, selected SKU, price, canonical and language links.
- Desktop 1440px and narrow mobile 390px/320px, English/Arabic, light/dark: readable content, no horizontal overflow, GSAP, search, language switching, exact photo, wishlist, compare and bag regression.
- New search form and read-only tool registration, invalid input and lifecycle cleanup. WebMCP registration is tested against an isolated simulated native interface, not claimed as an end-to-end external AI agent test.
- Existing analytics consent/withdrawal, DNT/GPC and safe allowlisted commerce event tests pass; production dependency audit has no known vulnerabilities.
- Tests block non-GET/HEAD requests and WhatsApp. No real orders or messages.

## Why an honest audit is not all 100

Unmodified installed SAGE 2.2.4 is used for reproduction. No analyzer source or score is changed. Raw evidence and screenshots are in ignored `output/playwright/audit-completeness/`.

- The semantic score uses a text-to-entire-HTML ratio, counting React's serialized catalogue and hydration data as markup. The page has a single main landmark and over 1,600 visible English words with server-rendered content. Removing required hydration is not a safe SEO fix.
- Its modern-image check treats video `<source>` elements and SVG logos as old image formats, and fails to parse valid WebP `srcset` width descriptors. Raster photographs are WebP; converting crisp vector logos or breaking responsive syntax would make the site worse.
- Its blocking-script check misses dynamically inserted scripts whose `async` property is true and flags a `nomodule` fallback that modern browsers skip. The opening logo is intentionally loaded early.
- Its WebMCP detector looks for the removed `navigator.modelContext` API. Current Chrome documentation uses `document.modelContext`; the implementation follows the current API without a fake compatibility object or heavy polyfill.
- Its FAQ Question completeness rule asks for voting/alternative-answer fields intended for other question formats. This store has no voting system, so vote counts are not fabricated.
- Its syllable threshold includes real model names and brand names. They remain accurate.
- A private HTTP preview legitimately loses protocol points; live HTTPS must be checked separately.

Reference: [Chrome WebMCP API updates](https://developer.chrome.com/docs/ai/webmcp/updates), [Chrome-maintained React hook](https://github.com/GoogleChromeLabs/use-webmcp-tool).

Sitemap count is the count of intentional public URLs, not an authority score. Do not add duplicate or thin pages to inflate it. Search Console accepts the sitemap URL; robots.txt and llms.txt are served on the website rather than submitted as sitemaps. Search positions and AI citations cannot be guaranteed by any score.

## Screenshot warning follow-up

The customer's screenshot shows a 94 SEO pillar score; the previously reported 96 is the content engine's overall score. These are different measurements.

The weak-anchor warning reproduces with a non-empty bag or wishlist: the icon link's only text node was its numeric badge (`1`), even though its accessible name was already descriptive. The header now also contains visually hidden, localized bag/wishlist text. Icons, badges, accessible names, routes and shopping state are unchanged. The earlier empty-bag check missed this case.

The opening reveal's decorative signature now uses the original SVG mark in an SVG image element, as its aperture already does. The primary header logo retains its preload. This removes the duplicate eager HTML image classification while keeping the exact mark, dimensions, frost, motion, session behavior, skip and reduced-motion support.

The six schema recommendations are one repeated recommendation for each of six FAQ questions. Required Question/Answer content is present. This store does not collect answer votes or accept alternative public answers; no vote counts are invented. The three script findings refer to a modern-browser-skipped `nomodule` fallback and two dynamically inserted scripts whose `async` properties are already true. No framework script order is changed to satisfy an attribute-only detector. See [MDN script execution guidance](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script) and [Google's distinction between Q&A and site-written FAQ content](https://developers.google.com/search/docs/appearance/structured-data/qapage).
