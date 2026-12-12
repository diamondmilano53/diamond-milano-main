# Checkout, customer details and full-screen hero preview

Preview: http://127.0.0.1:54958/ . This work is local only. No deployment, live database update or WhatsApp message was sent.

## Customer journey

- Checkout saves the request and opens its WhatsApp draft in one click. The customer still chooses Send in WhatsApp. An idempotency key and an immediate submission guard prevent duplicate requests.
- The checked save-details option creates a customer account and remembers its address on the same device. A private, HttpOnly browser cookie identifies it; typing an existing phone number or email does not grant access to another account. Customers can optionally add an email and password for access on another device.
- Delivery notes are remembered; gift messages remain on their particular order. Signing out revokes the saved-device token.
- Each order records the exact selected SKU, finish, photograph and product link. These are included in the WhatsApp draft. Very large drafts link to the protected owner order page instead.
- Orders go to Diamond Milano at +965 6779 5741. Murtaza at +965 9553 6453 is linked only by the floating customer-care WhatsApp button.
- The owner can see watch photographs in orders and print or save a photo invoice after recording payment or completion. The invoice preserves the product and shop details at purchase, including Shop No. 21, Souk Al-Mubarakiya and the customer's floor and unit. Printing requires the owner's Print action.

## Presentation and delivery

- The main campaign fills the first viewport below the announcement. Desktop copy sits beside the watch; mobile copy sits above it. Exact approved watch artwork is preserved. Small-height screens use a compact heading and button.
- Home navigation overlays the hero with a compact search control and becomes solid after scrolling. Men and Women category photographs fill their circular frames.
- The moving announcement, below-hero strip, service benefits, product care links, bag, checkout, delivery page and footer advertise free delivery across Kuwait in English and Arabic. The WhatsApp draft repeats this policy. Existing order delivery fees are already zero; product prices and totals were not changed.
- GSAP ScrollSmoother and ScrollTrigger run on browsing routes. The pinned watch rail moves physically right when scrolling down in either language. Checkout and account forms retain immediate native scrolling so a focused control does not move while being clicked. Reduced-motion preferences retain a static, usable layout.

## Validation and data boundaries

CLI Playwright evidence is in `output/playwright/checkout-launch/` and `output/playwright/scroll-gap-audit/`. The automated orders use the isolated, in-memory preview API and TEST references. WhatsApp navigation is intercepted; no message is sent. Existing preview records were preserved when refreshing backend modules.

- Next.js production build, TypeScript and ESLint passed.
- All 82 backend tests passed. The six checkout-profile and invoice tests also passed after checking floor/unit printing.
- Eighteen hero combinations passed: nine viewport sizes in both English and Arabic, with the complete watch visible and no text overlap or horizontal overflow.
- Four desktop/tablet/phone checkout journeys passed, including Arabic on a touch phone: moving free-delivery announcement, unchanged subtotal, free delivery in both summaries, one-click draft, correct recipient, exact photograph/product links, saved account and returning address. Paid/completed invoice photographs, printing layout and owner order photographs also passed.
- Six final scroll journeys passed across desktop, tablet and phone widths in both languages: scroll down moves cards right, scroll up restores their position, the section remains pinned, all six watches are reachable, button/keyboard controls work, reduced motion shuts off page-driven movement and no browser errors occur.

The source catalogue SHA-256 remains `14B4A10C2889BF6B4A512F15875F8C9E6FC0DA3FE852BA475B3FD544C9D14458`. Catalogue photos, product/variant IDs, prices and stock configuration remain unchanged by this refinement.

Migration `007-checkout-profiles-and-invoices.sql` adds the saved-device account and immutable invoice snapshot fields. The existing production startup command already runs migrations before starting the API. It has not been run against the live database.
