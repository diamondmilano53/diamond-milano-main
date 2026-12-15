# Shared sticky announcement

The existing dark announcement strip, stars and exact English/Arabic offer text are retained. It now lives once in the shared root storefront layout, outside ScrollSmoother, and stays sticky above the fixed header. Normal client-side home/collection/product/cart navigation preserves both the animation object/phase and the shopper's paused state.

A small named native button pauses/resumes the CSS loop with mouse, touch, Enter or Space. Duplicate visual copies remain hidden from assistive technology. Reduced-motion users receive one fully visible static message with no redundant motion button. Header/menu/anchor spacing and pinned-section offsets include the strip and safe-area height. Existing animation choices and durations are retained.

Chrome browser checks passed for desktop English/Arabic, narrow 390/320px mobile, landscape, direct exact-SKU product entry, scrolling and home→collection→product→cart navigation. They verify one strip, persistent DOM/animation, keyboard/touch pause, reduced motion, no horizontal overflow, a clear header and a pinned story fitting below it. Top/side safe areas were simulated through the same CSS variables used by env(safe-area-inset-*). Physical Android/iOS hardware was not tested. No orders or WhatsApp messages were submitted.

Changes are restricted to the shared strip, header/pinning geometry and their verification. Offer terms, stock, pricing, analytics and admin controls are unchanged.
