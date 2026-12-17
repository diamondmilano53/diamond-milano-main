# Announcement, footer and consent layout corrections

- Removed the announcement pause button, React pause state and unused control CSS. The shared strip keeps its existing continuous loop through normal navigation and hover. Existing operating-system reduced-motion behavior remains respected.
- Moved the single official Evolix Studio credit into the middle footer position, replacing the Kuwait/language text. A three-column grid keeps it centered on desktop and a centered stack keeps the same order on phones. Legal links have clearance above the fixed mobile navigation.
- Reduced the inline cookie panel to approximately 68px on desktop and 135px on narrow mobile, using shorter bilingual copy and an inline privacy link. Both consent choices keep equal treatment and 44px touch targets. The existing footer settings link remains available.
- Fixed a first-click issue revealed by the compact panel: native wrapper scrolling could be reset by ScrollSmoother between pointer-down and click. Cookie controls and their footer settings link now transfer that offset into the smoother before its focus handler runs. Already visible cookie controls remain still; offscreen focus retains the usual scroll behavior. The scoped listener is cleaned up on route or motion-mode changes.

## Validation

- Four browser cases cover English/Arabic, light/dark, 1440px desktop and 390px/320px mobile. They verify dimensions, clickable consent choices, remembered rejection, footer reopen, acceptance, withdrawal, exactly one intended page view after acceptance, and no Google calls before consent or following rejection/withdrawal. Vendor requests are intercepted; no real analytics events are sent.
- Seven announcement scenarios cover deep product links and home → collection → selected product → bag navigation, continuous animation, no pause control, a single persistent strip/animation, hover, header clearance, mobile landscape, simulated safe areas and reduced motion. The exact finish remains DM-002-01 at KWD 10.000 in the bag.
- The centered official credit and privacy/terms/settings links are checked geometrically and for unobscured hit targets. Screenshots are in ignored `output/playwright/compact-storefront-ui/`.
- No JavaScript errors or horizontal overflow in the passing browser cases. Tests use Chrome desktop/mobile emulation, not physical Android/iOS hardware.
- TypeScript/Next, Cloudflare production build, analytics privacy unit checks and ESLint pass (ESLint retains one existing warning for the root document head).

No prices, stock, SKU identities, catalogue records, checkout APIs, order logic or database schemas are changed. No real orders or WhatsApp messages are sent, and the backend does not need redeploying.
