# API conventions

Base path `/api`; JSON requests and responses except evidence-image responses. Errors: `{success:false,error:{code,message},request_id}`. Monetary JSON strings use STORE_CURRENCY/CURRENCY_DECIMALS; database snapshots retain currency. No frontend prices are authoritative. Bearer tokens and tracking tokens must be kept private. All pages use bounded limit/offset or catalogue next_cursor. Admin writes require role permission. Data with authentication is no-store.

## Admin

### POST /api/admin/auth/login

Auth: Public, rate limited.

Request: email,password.

Response: {token,admin}.

Errors: 400 validation; 404 missing; 409 conflict; 429 rate limit; 500 generic internal error.

### GET /api/admin/auth/me

Auth: Admin Bearer JWT.

Request: None.

Response: {admin}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/auth/logout

Auth: Admin Bearer JWT.

Request: None.

Response: {success}; revokes prior admin tokens.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/dashboard

Auth: Admin Bearer JWT.

Request: None.

Response: DB metrics: orders_today/orders_this_month, online collections, cash/refund totals, customer/product counts, recent orders.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/reports

Auth: Admin Bearer JWT.

Request: None.

Response: {orders_by_status,sales_by_date,top_products}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/products

Auth: Admin Bearer JWT.

Request: Public filters + status (UNLISTED aliases INACTIVE), inventory:low|tracked|untracked.

Response: {products,total,next_cursor}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/products/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {product}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products

Auth: Admin Bearer JWT.

Request: name_en and/or name_ar, slug, selling_price, regular_price?, category_id?, brand_id?, sku?, barcode?, status:ACTIVE|INACTIVE|UNLISTED|ARCHIVED, stock_status, inventory_quantity? (null=untracked), images:[{url,alt_en,alt_ar}] (1–8), priority?, routine_step?, short_description_en/ar?, details_en/ar?, how_to_use_en/ar?, seo_title_en/ar?, seo_description_en/ar?, additional_category_ids?, custom_fields?.

Response: {success,id,slug}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/products/:id

Auth: Admin Bearer JWT.

Request: Full product replacement: name_en and/or name_ar, slug, selling_price, regular_price?, category_id?, brand_id?, sku?, barcode?, status:ACTIVE|INACTIVE|UNLISTED|ARCHIVED, stock_status, inventory_quantity? (null=untracked), images:[{url,alt_en,alt_ar}] (1–8), priority?, routine_step?, short_description_en/ar?, details_en/ar?, how_to_use_en/ar?, seo_title_en/ar?, seo_description_en/ar?, additional_category_ids?, custom_fields?.

Response: {success,id,slug}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/live

Auth: Admin Bearer JWT.

Request: None.

Response: {id,status,stock_status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/unlist

Auth: Admin Bearer JWT.

Request: None.

Response: {id,status,stock_status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/out-of-stock

Auth: Admin Bearer JWT.

Request: None.

Response: {id,status,stock_status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/in-stock

Auth: Admin Bearer JWT.

Request: None.

Response: {id,status,stock_status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/archive

Auth: Admin Bearer JWT.

Request: None.

Response: {id,status,stock_status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/restore

Auth: Admin Bearer JWT.

Request: None.

Response: {id,status,stock_status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/bulk

Auth: Admin Bearer JWT.

Request: ids (1–100), action:publish|unpublish|archive|delete|in_stock|out_of_stock|category|brand|inventory|add_category|remove_category, value when needed.

Response: {updated}; delete is soft deletion only.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/product-views

Auth: Admin Bearer JWT.

Request: None.

Response: Own saved filters.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/product-views

Auth: Admin Bearer JWT.

Request: name,filters.

Response: Saved view.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### DELETE /api/admin/product-views/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {success}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/categories

Auth: Admin Bearer JWT.

Request: limit,offset.

Response: Taxonomy array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/categories

Auth: Admin Bearer JWT.

Request: name_en/name_ar (brands also accepts name), slug?, image_url?, image_alt_en/ar?, priority?, status:ACTIVE|INACTIVE; category badge_en/ar?.

Response: Taxonomy record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/categories/:id

Auth: Admin Bearer JWT.

Request: Full replacement, same fields as create (slug retained).

Response: Taxonomy record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/categories/:id/archive

Auth: Admin Bearer JWT.

Request: None.

Response: Record, status INACTIVE.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/brands

Auth: Admin Bearer JWT.

Request: limit,offset.

Response: Taxonomy array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/brands

Auth: Admin Bearer JWT.

Request: name_en/name_ar (brands also accepts name), slug?, image_url?, image_alt_en/ar?, priority?, status:ACTIVE|INACTIVE; category badge_en/ar?.

Response: Taxonomy record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/brands/:id

Auth: Admin Bearer JWT.

Request: Full replacement, same fields as create (slug retained).

Response: Taxonomy record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/brands/:id/archive

Auth: Admin Bearer JWT.

Request: None.

Response: Record, status INACTIVE.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/products/:id/variants

Auth: Admin Bearer JWT.

Request: None.

Response: {enabled,variants}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/products/:id/variants

Auth: Admin Bearer JWT.

Request: enabled:boolean.

Response: {success}; active variant required to enable.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/products/:id/variants

Auth: Admin Bearer JWT.

Request: name_en and/or name_ar, optional color_hex (#RRGGBB or null),sku?,image_url?,stock_status,status:DRAFT|ACTIVE|ARCHIVED,inventory_quantity?,priority?.

Response: Variant record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/products/:id/variants/:variant

Auth: Admin Bearer JWT.

Request: name_en and/or name_ar, optional color_hex (#RRGGBB or null),sku?,image_url?,stock_status,status:DRAFT|ACTIVE|ARCHIVED,inventory_quantity?,priority?.

Response: Variant record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/product-fields

Auth: Admin Bearer JWT.

Request: None.

Response: Custom-field definitions.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/settings/product-fields

Auth: Admin Bearer JWT.

Request: definitions:[{key,type:text|number|boolean,label_en,label_ar?,visible}] max30.

Response: {success}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/customers

Auth: Admin Bearer JWT.

Request: search,limit,offset.

Response: Safe customer list with order_count,total_order_value.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/customers/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {customer,addresses,orders,summary}; no password hash.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/orders

Auth: Admin Bearer JWT.

Request: status?,limit,offset.

Response: Order summaries.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/orders/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {order,items,history,payments}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/admin/orders/:id/status

Auth: Admin Bearer JWT.

Request: status,reason? (max1000).

Response: {success,status}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/offers

Auth: Admin Bearer JWT.

Request: None.

Response: Percentage offer array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/offers

Auth: Admin Bearer JWT.

Request: title_en or name, title_ar?, discount_percent (0–100], exactly one product_id/category_id, starts_at?, ends_at?, priority?, active?.

Response: Offer record; PATCH expects complete definition.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/admin/offers/:id

Auth: Admin Bearer JWT.

Request: title_en or name, title_ar?, discount_percent (0–100], exactly one product_id/category_id, starts_at?, ends_at?, priority?, active?.

Response: Offer record; PATCH expects complete definition.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/offers/:id/activate

Auth: Admin Bearer JWT.

Request: None.

Response: Offer record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/offers/:id/deactivate

Auth: Admin Bearer JWT.

Request: None.

Response: Offer record.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/discounts

Auth: Admin Bearer JWT.

Request: None.

Response: Discount array with uses/state.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/discounts

Auth: Admin Bearer JWT.

Request: title,type:PRODUCT|ORDER|BXGY|SHIPPING,method:CODE|AUTOMATIC,code? (required for CODE),value_type:PERCENT|FIXED,value,target:ALL|PRODUCTS|CATEGORIES|BRANDS,target_ids?,get_target?,get_ids?,minimum_amount?,buy_quantity?,get_quantity?,usage_limit?,once_per_customer?,combines?,active?,starts_at?,ends_at?.

Response: {id}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PUT /api/admin/discounts/:id

Auth: Admin Bearer JWT.

Request: title,type:PRODUCT|ORDER|BXGY|SHIPPING,method:CODE|AUTOMATIC,code? (required for CODE),value_type:PERCENT|FIXED,value,target:ALL|PRODUCTS|CATEGORIES|BRANDS,target_ids?,get_target?,get_ids?,minimum_amount?,buy_quantity?,get_quantity?,usage_limit?,once_per_customer?,combines?,active?,starts_at?,ends_at?.

Response: {id}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/admin/discounts/:id

Auth: Admin Bearer JWT.

Request: active:boolean.

Response: {success}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### DELETE /api/admin/discounts/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {success}; used discounts must be disabled.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/settings

Auth: Admin Bearer JWT.

Request: None.

Response: Non-secret grouped settings.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/admin/settings

Auth: Admin Bearer JWT.

Request: {general?,delivery?,tax?,contact?,social?,payments?,checkout?,accounts?}; allowlisted fields only.

Response: {success}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/images

Auth: Admin Bearer JWT.

Request: data:JPEG/PNG/WebP base64 data URI <=4MB,purpose:product|category|brand|content.

Response: {id,url,width,height,bytes}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/media

Auth: Admin Bearer JWT.

Request: limit,offset.

Response: Managed media array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### DELETE /api/admin/media/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {success}; referenced media returns 409.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/payments

Auth: Admin Bearer JWT.

Request: limit,offset.

Response: Payment ledger summaries.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/payments/config

Auth: Admin Bearer JWT.

Request: None.

Response: Provider/mode/readiness without secrets; no remote probe.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/payments/mock/:invoice

Auth: Admin Bearer JWT.

Request: status:SUCCESS|FAILED.

Response: {success,status}; development/test only.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/payments/:id/reconcile

Auth: Admin Bearer JWT.

Request: None.

Response: {success,status}; queries configured provider.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/refunds

Auth: Admin Bearer JWT.

Request: limit,offset.

Response: Refund ledger.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/orders/:number/refunds

Auth: Admin Bearer JWT.

Request: amount,reason,idempotency_key.

Response: Refund record; UNKNOWN reserves balance and must not be retried remotely.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/returns

Auth: Admin Bearer JWT.

Request: None.

Response: Up to100 return requests.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/returns/:id

Auth: Admin Bearer JWT.

Request: None.

Response: {return,evidence,history}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/returns/:id/evidence/:image

Auth: Admin Bearer JWT.

Request: None.

Response: Private WebP binary.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/admin/returns/:id

Auth: Admin Bearer JWT.

Request: status:APPROVED|REJECTED|RECEIVED|CLOSED, admin_note?.

Response: {success}; transition validated.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/admin/orders/:number/cash

Auth: Admin Bearer JWT.

Request: None.

Response: Cash ledger array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/admin/orders/:number/cash

Auth: Admin Bearer JWT.

Request: kind:COLLECTION|REFUND,amount,note,idempotency_key.

Response: {success,id}; full cash collection once after dispatch.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.
