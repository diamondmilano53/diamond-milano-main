# GA4 private validation

Stream supplied by the store: **Diamond Milano Website**, `https://diamondmilano.com`, measurement ID **G-RKXD3E7PDJ**. The store's setup reports Enhanced Measurement switched off. This branch reuses the existing adapter; it does not add another Google tag. Production activation has not been performed.

## Changes and findings

Real Google-tag code was loaded only after explicit consent in the synthetic browser preview. Every subsequent Google collection request was intercepted and answered locally; no test commerce events were delivered to the property. The first test exposed an extra container-initialization page view carrying the raw URL, in addition to the intended manual page view. Applying global `send_page_view:false`, sanitized `page_location` and empty `page_referrer` **before** Google's container initializes fixes that observed behavior. The same safe defaults still apply per event.

UTM/campaign parsing has been removed. Neither campaign text nor other URL parameters, searches, click IDs or full referrers are sent. The bilingual privacy notice now explains optional Google browser identifiers, the measured shopping actions, consent and withdrawal, browser privacy flags, disabled advertising features and the difference between an enquiry and a paid sale. It links to Google's privacy policy.

## Preview evidence

`tests/ga4-consent-preview.mjs` uses synthetic product/order details and browser network interception. It checks:

- Zero Google requests before consent, after decline and after withdrawal.
- Exactly one intended `page_view`, `view_item` and `add_to_cart` for each tested action in desktop English and mobile Arabic.
- Canonical SKU, quantity, numeric KWD price/value; no URL query text or campaign values.
- Do Not Track / Global Privacy Control override even previously saved analytics permission.
- English/Arabic privacy copy and RTL.
- Synthetic checkout fields, unsent WhatsApp draft and order reference stay out of Google requests. Saving a request and opening WhatsApp do not emit `purchase`.
- Customer account and staff/admin pages load no Google tag and send no page events for those paths.

The browser test mocks the checkout response and blocks outbound WhatsApp; it does not create a live order. Unit checks cover unpriced finishes, invalid events, consent revocation and safe global initialization. Scoped lint and an independently built OpenNext artifact are also required before release.

The reported event items contain only validated SKU, quantity and canonical numeric price. Currency is KWD; missing prices omit value. Google also supplies its normal consent/browser/session transport fields. Contact/address inputs, arbitrary text, WhatsApp URLs, order references and checkout notes are excluded. The code keeps advertising storage, advertising user data and personalization denied, with Google signals and ad-personalization signals disabled.

## Exact configuration destination

The flags belong to the **frontend Cloudflare Worker named `diamond-milano`**, under its runtime Variables and Secrets settings. They do **not** belong to the Render API or a browser configuration field:

```
GA4_MEASUREMENT_ID=G-RKXD3E7PDJ
GA4_MANUAL_COLLECTION_READY=true
```

These are runtime server variables. The generated OpenNext handler retains the `process.env.GA4_MANUAL_COLLECTION_READY` / `process.env.GA4_MEASUREMENT_ID` reads; the compatibility date and `nodejs_compat` enable Cloudflare's [runtime process.env support](https://developers.cloudflare.com/workers/runtime-apis/nodejs/process/). Setting build-system variables alone is insufficient. No valid ID/readiness flag is introduced into the production configuration by this preview.

After the scoped code is reviewed, deploy the independently built frontend with the gate off. Before activation, confirm the web stream still has Enhanced Measurement/history views, form/outbound capture and user-provided data collection disabled. Google explains that [manual page-view control does not override Enhanced Measurement history capture](https://developers.google.com/analytics/devguides/collection/ga4/views?client_type=gtag). Then apply the runtime settings, verify one consented visit in Realtime and repeat decline/withdrawal/privacy-flag network checks on the real domain. No real orders are needed. Paid-sale conversion remains a separate, verified manual-collection integration, not a checkout enquiry event.

The configured local server is used only while the interception tests run. Its tracking flags should be removed afterwards so an ordinary interactive local visit cannot populate the production property. Disable the readiness flag to stop activation on new page loads if rollback is needed.

The separate order-alert preview and queued storefront editor are not included in this branch.
