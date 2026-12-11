-- Diamond Milano presentation data uses the existing retail catalogue and orders.
ALTER TABLE products ADD COLUMN price_on_request BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE product_variants ADD COLUMN selling_price NUMERIC(18,3) CHECK(selling_price>=0);
ALTER TABLE product_variants ADD COLUMN price_on_request BOOLEAN;
ALTER TABLE product_variants ADD COLUMN storefront_index INT CHECK(storefront_index>=0);
ALTER TABLE product_variants ADD COLUMN presentation JSONB NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX stable_storefront_variant ON product_variants(product_id,storefront_index) WHERE storefront_index IS NOT NULL;
CREATE TABLE storefront_products(product_id INT PRIMARY KEY REFERENCES products(id),store_key TEXT UNIQUE NOT NULL,presentation JSONB NOT NULL DEFAULT '{}');
CREATE TABLE storefront_media(key TEXT PRIMARY KEY,url TEXT NOT NULL,metadata JSONB NOT NULL,file_path TEXT);
ALTER TABLE orders ADD COLUMN whatsapp_details JSONB;
ALTER TABLE orders ADD COLUMN whatsapp_status TEXT CHECK(whatsapp_status IN ('awaiting-whatsapp','confirmed','awaiting-payment','paid','fulfilled','cancelled'));
ALTER TABLE orders ADD COLUMN pricing_pending BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE orders ADD COLUMN owner_note TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN quoted_total NUMERIC(18,3) CHECK(quoted_total>=0);
ALTER TABLE orders ADD COLUMN customer_details_deleted_at TIMESTAMPTZ;
ALTER TABLE order_items ADD COLUMN sku_at_purchase TEXT;
ALTER TABLE order_items ADD COLUMN price_on_request BOOLEAN NOT NULL DEFAULT false;
