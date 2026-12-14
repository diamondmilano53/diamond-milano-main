-- These are two distinct case finishes; only the original duplicate labels change.
UPDATE product_variants AS variant
SET name_en = fix.name_en, name_ar = fix.name_ar
FROM storefront_products AS product,
  (VALUES
    ('DM-022-02', '160', 'Green strap · silver-tone case', 'حزام أخضر · علبة بلون فضي'),
    ('DM-022-05', '192', 'Green strap · dark case', 'حزام أخضر · علبة داكنة')
  ) AS fix(sku, hero, name_en, name_ar)
WHERE variant.product_id = product.product_id
  AND product.store_key = 'square-sport-strap'
  AND variant.sku = fix.sku
  AND variant.name_en = 'Green strap · dark bezel'
  AND variant.name_ar = 'حزام أخضر · إطار داكن'
  AND variant.image_url = '/media/' || fix.hero
  AND variant.presentation->'images'->>0 = fix.hero;
