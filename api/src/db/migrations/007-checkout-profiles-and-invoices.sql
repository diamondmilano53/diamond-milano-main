ALTER TABLE customers ALTER COLUMN email DROP NOT NULL;
ALTER TABLE customers ADD COLUMN checkout_account BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE customers ADD COLUMN contact_email TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN checkout_key TEXT UNIQUE;
ALTER TABLE customers ADD COLUMN checkout_expires_at TIMESTAMPTZ;
ALTER TABLE order_items ADD COLUMN image_at_purchase TEXT;
ALTER TABLE order_items ADD COLUMN product_path_at_purchase TEXT;
ALTER TABLE orders ADD COLUMN store_at_purchase JSONB NOT NULL DEFAULT '{}';
