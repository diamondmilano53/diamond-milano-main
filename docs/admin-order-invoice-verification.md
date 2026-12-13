# Private admin order and invoice verification

Verified on 13 December 2026 using the isolated preview database.

- Fixture TEST-000023 saved the customer name, phone, email and full delivery address, including floor and unit.
- The order saved exact SKU DM-015-07, Silver · pale blue, quantity 2, unit price KWD 12.000 and total KWD 24.000.
- Saved customer details reloaded correctly from the customer profile.
- Desktop and mobile admin views showed those details, the correct watch photo and the exact-finish product link.
- The invoice photograph matched the source bytes by SHA-256, rather than using another finish's image.
- The invoice endpoint rejected access before the shop recorded payment. The fixture was then marked paid and fulfilled to test its completed-order invoice.
- Print / Save PDF invoked browser printing. Print controls were hidden in print layout. A PDF with the customer details and exact product photo was generated.
- Six existing checkout-profile backend tests passed, covering saved details, private account ownership, invoice access and preserving invoice image snapshots.

Evidence is in output/playwright/admin-order-verification/verification.json, order-details-desktop.png, order-details-mobile.png, invoice-print-preview.png and TEST-invoice-TEST-000023.pdf.

All writes were to the isolated test database. No live customer records, live order status or payment records were changed. No real WhatsApp message or physical print job was sent.
