-- Reviewed all 28 watch designs against their original and editorial photos.
UPDATE products p SET category_id=c.id,updated_at=NOW()
FROM storefront_products s,(VALUES
('timeme','men'),
('juste','men'),
('forma','women'),
('rettangolo','women'),
('fleur','women'),
('cushion-classic','men'),
('sport-square','men'),
('tonneau-classic','women'),
('tonneau-sport','women'),
('cushion-signature','women'),
('petite-round','women'),
('square-elegance','women'),
('serpentine-round','women'),
('teardrop-cuff','women'),
('petite-roman','women'),
('round-classic','men'),
('oval-classic','women'),
('sport-round','men'),
('serpentine-tonneau','women'),
('jewel-round','women'),
('jewel-square','women'),
('square-sport-strap','men'),
('colour-studio','women'),
('petite-square','women'),
('integrated-round','women'),
('sport-octagon','men'),
('linear-round','men'),
('roman-classic','men')
) AS reviewed(store_key,gender),categories c
WHERE s.product_id=p.id AND s.store_key=reviewed.store_key AND c.slug=reviewed.gender;
