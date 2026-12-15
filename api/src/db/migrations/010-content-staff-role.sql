-- Add a content-only staff capability without changing existing users or roles.
ALTER TABLE admin_users DROP CONSTRAINT admin_users_role_check;
ALTER TABLE admin_users ADD CONSTRAINT admin_users_role_check CHECK(role IN ('SUPER_ADMIN','ADMIN','CATALOG_MANAGER','ORDER_MANAGER','CONTENT_MANAGER'));
