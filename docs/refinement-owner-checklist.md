# Diamond Milano private refinement review

Reviewed on 13 December 2026. The presentation changes are for private review. No live catalogue, prices, stock, customer records, orders or original Drive files were changed.

## Confirmed business information

- Diamond Milano operates from Shop No. 21, Souk Al-Mubarakiya, Kuwait City, Kuwait.
- The supplied Arabic shop name is شركة كيفية المطيري للتجارة العامة.
- Delivery is free across Kuwait. The shop arranges timing with the customer before dispatch.
- Watch enquiries and checkout order drafts go to +965 6779 5741.
- The floating WhatsApp control connects to Murtaza for customer care at +965 9553 6453. Business-page text explains this role without adding another link to that number.
- Checkout saves the selected SKU, finish, quantity, customer details and order reference. The customer sends the prepared message in WhatsApp. The team confirms availability, the final total, payment arrangements and delivery. Saving a reference does not confirm payment.

These facts come from the owner-approved project records in [store-identity.json](../web/src/data/store-identity.json), [order-contacts.ts](../web/src/lib/order-contacts.ts), the existing checkout implementation and approved delivery copy.

## Product information the business still needs to supply

There are 28 model IDs and 172 active finishes in the current catalogue. All 172 finishes lack all ten core technical fields, for a total of 1,720 unresolved field slots. The verification registry has no completed records. This does not imply that every finish has different physical construction. Shared specifications require an explicit supplier confirmation naming the applicable SKUs.

The [172-row exact-SKU checklist](refinement-facts-by-sku.csv) records every active finish, its unchanged route, the ten missing fields and the linked photography requirements. Inactive DM-002-02 and DM-021-05 are excluded. Match supplier information by SKU, including the separate JustDate editions, closed/open tonneau dials and additional -B designs.

| Field | Required evidence or answer |
| --- | --- |
| Movement | Actual movement type, supplier record and calibre if the business intends to advertise it. Dial text does not verify the movement. |
| Case dimensions | Measured round diameter or shaped-case width × length, units, and whether crown or lugs are included. Supply thickness if it will be advertised. |
| Case material | Base material and any coating/plating separately. A colour description such as gold-tone does not establish a material. |
| Bracelet or strap material | Actual construction/material and relevant coating, for this exact finish. |
| Crystal/glass | Verified glass or crystal type. |
| Water resistance | Tested or supplier-supported rating and the care instructions that apply. Do not inherit an original luxury-brand rating. |
| Working functions | Functions that work on the actual watch, including date, bezel, subdials or chronograph where applicable. |
| Fit and adjustment | Minimum/maximum fit, adjustment options, clasp/fastening and who performs adjustment. |
| Package contents | Exactly what is supplied with each order. A photographed display box does not establish included contents. |
| Warranty | Provider, duration, coverage, exclusions, required proof and claim process, or an explicit statement that no warranty is offered. |

Record English and Arabic values, units where relevant, the supplier document/page or measurement record, the date and the exact applicable SKUs in [catalogue-specifications.json](../config/catalogue-specifications.json). Only verified fields should reach technical shopping filters.

There are also **56 active finishes with brand assignments still in REVIEW** in [catalogue-brand-evidence.json](../config/catalogue-brand-evidence.json). Confirm them from an original dial, packaging or owner-approved records. Model display-name approval does not establish manufacturer identity.

## Policies and customer assistance

The delivery charge and destination are confirmed. The following facts remain unresolved.

- Returns and exchanges need written eligibility, time limits, required product/packaging condition, exclusions, the request process, refund method and responsibility for collection/delivery charges.
- Warranty needs the provider, duration, scope, exclusions and the claim/service procedure for each applicable SKU.
- Delivery needs the normal scheduling process, dispatch and delivery estimates, any cutoff times and how unsuccessful delivery attempts are handled. Do not promise a delivery deadline until approved.
- Stock needs current owner-managed availability/quantity and the process for confirming an order. Existing stock bindings remain in use.
- The shop needs approved opening hours and customer-care hours, plus a map pin and support email if the business wants these displayed.
- The owner should confirm the Arabic registered shop name and how it should appear with the Diamond Milano trading name on invoices and public pages.
- Payment needs the methods accepted by the shop and when payment is required. The current copy says arrangements are confirmed on WhatsApp.

The revised public service pages explain what customers should ask before payment and link to the shop. No return period, warranty coverage or payment method was invented.

## Photograph and campaign requirements

The current evidence list links 187 client-source images across the 172 finishes. **158 finishes have only one linked client image**, while 14 have multiple. These counts do not establish that the images are independent camera photographs. Existing generated artwork and dial/bracelet crops do not supply additional viewing angles.

For each finish, request a clear front photograph, a case-side/crown view, its actual caseback, and the bracelet clasp or strap fastening. Obtain a real wrist photograph if the business wants a wrist campaign. Photograph the actual included package after its contents are confirmed.

The exact-SKU checklist includes source filenames and the required additional views. The more detailed [existing photography evidence sheet](../output/content-cleanup/photography-by-variant.csv) also records source Drive folders and specific front-photo reshoot notes. These source records were preserved. No alternate colour or similar model was used as evidence.

The card-image pass also supplies a focused [94-row primary-photograph review list](catalogue-primary-photo-review.csv). These exact-SKU records retain their existing source photographs while requesting review for a neutral front view, consistent whole-watch scale and readable details. Their shared card canvas improves layout consistency, but it cannot remove packaging, recover unreadable product detail or prove an additional angle. The business must supply better photographs where the retained source remains unsuitable.

The storefront sign photograph has been removed from the homepage, About and Contact pages at the owner’s request. The original supplied source and its optimized copy are retained in the local private archive at var/private-assets/diamond-milano-shop-21.webp. The image is excluded from the published assets. Current ordering and care contacts remain controlled by the existing store configuration.

For future campaigns, a current clean storefront photograph, a shop interior photograph and permission-cleared real wrist photographs would improve the available material. They are requests, not assets already supplied.

## Records inspected

- Current product and finish data in [products.json](../web/src/data/products.json).
- The ten core field definitions in [specification-fields.json](../web/src/data/specification-fields.json).
- The exact-SKU verification policy and empty fact registry in [catalogue-specifications.json](../config/catalogue-specifications.json).
- Brand confirmations and REVIEW records in [catalogue-brand-evidence.json](../config/catalogue-brand-evidence.json).
- The per-variant missing-fact and photo inventories in [the previous content audit](public-content-cleanup.md).
- Current business identity, contact-role configuration, checkout and existing delivery/service pages.

The previous launch-content documents describe an earlier unpriced, pre-domain stage. Their price/domain statements have been superseded by the current catalogue and live-domain setup. The unresolved technical and policy items listed here remain open.
