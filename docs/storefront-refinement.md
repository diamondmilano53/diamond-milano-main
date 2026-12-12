# Diamond Milano storefront refinement

The implementation is on the local `fix/catalogue-shopper-flow` branch. The preview uses isolated test data. The staging store and original Drive folders received no writes.

## Implemented

- An opaque ivory sticky header keeps a reserved place in page flow. It stays readable while scrolling in either direction. Keyboard menus, focus return, search, language switching and bag links work.
- Manrope remains the shopping font. The existing licensed Italiana font is used selectively for editorial headings. Noto Sans Arabic is stored locally and has its own line height and spacing.
- The homepage runs from the stone hero through style tiles, The Signature Edit, the four-item service strip, the approved Time Me close-up, a short introduction, brand links and the footer.
- Style tiles crop exact original references for DM-010-01, DM-007-01 and DM-003-01. Published products determine whether a style is offered. A current finish is used if the featured reference is unavailable.
- Product images use consistent 4:5 frames. Comparison is a small secondary action. Grouping retains finish URLs, gender and edition distinctions. All 172 finishes remain available through the All finishes view.
- Men and Women initially show one card per confirmed finish. There are currently 82 men’s and 90 women’s finishes. Twenty are also listed in Unisex. All 172 active finishes now have an owner-confirmed primary audience.
- The purchase panel has photographic finish selectors, the full selected finish name, current price state, quantity, Add to Bag, wishlist, comparison and client-care links.
- The gallery opens with the whole photo fitted to the view. Its Zoom control enables pan by touch, mouse dragging or keyboard scrolling. The dialog holds background scrolling and restores focus after Escape.
- The mobile purchase bar follows the selected variant and quantity. It appears when the main purchase action leaves view, and coordinates with the general navigation.
- Bag and checkout use shorter headings, product photos, selected finishes, truthful pending subtotals, grouped address fields and an explicit WhatsApp order request. Existing Kuwait address requirements are retained.
- Our Story, Magazine and client care use concise customer wording. The customer footer omits the logo-reveal replay and administration link. Existing administration routes and access controls remain available.
- The shared name registry now applies 16 luxury collection design references, including Datejust and Lady-Datejust. All displayed names are owner-approved. Twelve groups retain descriptive names; exact luxury-reference evidence remains unverified. Source identifiers and old product links stay connected. The owner’s custom names take priority.
- Saved per-colour audience choices drive shopping filters and search. Returning to the storefront tab reloads the catalogue. The one-time listing importer preserves explicit stored audience and brand choices.

## Validation

The checks use loopback servers and test accounts. Browser submission tests intercept or avoid order requests and WhatsApp navigation.

- Playwright covered 390px, 768px and 1440px in English and Arabic. It checked scrolling header position, menus, search and empty states, filter scrolling, reset, sorting, swatches, deep links, zoom/focus, wishlist, comparison, bag edits and checkout.
- The targeted owner test used the admin product editor to move one exact colour from REVIEW to Women and then Men. Both changes appeared in collection/search after returning to the shop tab. Its model name, images, stock and price stayed aligned, and the fixture was restored.
- Independent catalogue tests cover all 172 identities, historical links, grouped-finish coverage, names, old and new search terms, owner overrides and KWD subtotals.
- All 172 active product routes opened the correct hero and SKU. Both inactive variants returned 404.
- The backend suite passed 72 tests before the naming addition. The focused catalogue identity and storefront tests passed again with the shared names and order snapshots.
- TypeScript, the Next.js production build, ESLint and the whitespace check passed.

## Review files

- [Desktop, tablet and phone screenshots](../output/playwright/storefront/index.html)
- [Model name proposals and admin steps](watch-model-names.md)
- [Missing business content](storefront-launch-content.md)
- [Per-SKU photography replacement list](storefront-photography.md)
- [Source and audience review](catalogue-shopper-review.md)

Before a future deployment, the three style crops and approved Time Me macro need to be included in the existing R2 asset upload. The new Arabic font is a frontend static asset. Pricing, the custom domain and the outstanding business terms remain launch inputs.

## Smooth scrolling and opening reveal

The shared storefront layout initializes Lenis 1.3.30 for mouse-wheel smoothing across every storefront route. Touch momentum and nested scrolling stay native. Open dialogs stop background scrolling, and route changes stop residual scroll movement. Reduced-motion visitors use native scrolling and bypass the reveal; changing this preference also updates the current page.

On the first visit in a tab session, the existing Diamond Milano logo opens on forest green and expands to reveal the store in 1.8 seconds. Skip intro and Escape close it immediately. It does not replay on internal navigation or refresh within that tab session. No introduction is shown before hydration or when JavaScript is disabled.
