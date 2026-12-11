# API conventions

Base path `/api`; JSON requests and responses except evidence-image responses. Errors: `{success:false,error:{code,message},request_id}`. Monetary JSON strings use STORE_CURRENCY/CURRENCY_DECIMALS; database snapshots retain currency. No frontend prices are authoritative. Bearer tokens and tracking tokens must be kept private. All pages use bounded limit/offset or catalogue next_cursor. Admin writes require role permission. Data with authentication is no-store.

## Public

### GET /api/health

Auth: Public / optional customer JWT.

Request: None.

Response: {ok, service, database}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/products

Auth: Public / optional customer JWT.

Request: limit(1–60), offset, cursor, search, category slug, brand slug, min_price, max_price, sort, stock_status, offers=true.

Response: {products,next_cursor}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/products/:slug

Auth: Public / optional customer JWT.

Request: None.

Response: {product}, including bilingual content_sections, images and enabled variants.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/categories

Auth: Public / optional customer JWT.

Request: None.

Response: Category array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/brands

Auth: Public / optional customer JWT.

Request: None.

Response: Active brands with visible-product counts.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/search

Auth: Public / optional customer JWT.

Request: q or search, same filters as products.

Response: {products,next_cursor}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/settings

Auth: Public / optional customer JWT.

Request: None.

Response: Public non-secret settings.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/recommendations

Auth: Public / optional customer JWT.

Request: ids=1,2.

Response: {products}, up to 8.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

## Customer

### POST /api/auth/register

Auth: Public, rate limited.

Request: name, email, password (12+ characters; max 72 UTF-8 bytes).

Response: 201 {customer,token}; HttpOnly cookie.

Errors: 400 validation; 404 missing; 409 conflict; 429 rate limit; 500 generic internal error.

### POST /api/auth/login

Auth: Public, rate limited.

Request: email,password.

Response: {customer,token}; HttpOnly cookie.

Errors: 400 validation; 404 missing; 409 conflict; 429 rate limit; 500 generic internal error.

### POST /api/auth/logout

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: None.

Response: {success}; revokes all existing customer sessions.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/account/me

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: None.

Response: {customer}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/account/me

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: name, phone in international +country format.

Response: {customer}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/account/addresses

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: None.

Response: Address array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/account/addresses

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: country,region,area,street,building; optional governorate,block,floor,apartment,notes,postal_code,label,is_default.

Response: Address.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### PATCH /api/account/addresses/:id

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: Complete address, same fields as create.

Response: Address.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### DELETE /api/account/addresses/:id

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: None.

Response: {success}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/account/orders

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: limit,offset.

Response: Order summary array.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/account/orders/:number

Auth: Customer Bearer JWT or HttpOnly cookie.

Request: None.

Response: {order,items,history,payments}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

## Commerce

### POST /api/cart/quote

Auth: Public / optional customer JWT.

Request: items:[{productId,qty,variantId?}], area?, discount_code?, phone?.

Response: Pricing quote: items,subtotal,discounts,discount_amount,delivery_fee,tax_amount,total,currency,delivery_available,remaining_for_free_delivery.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/checkout

Auth: Public / optional customer JWT.

Request: idempotencyKey (20–100 alphanumeric/hyphen), items, customer:{name,phone,email?,address}, payment_method:COD|ONLINE, discount_code?, save_address?.

Response: 201 {success,order,tracking_token,payment}; replay may be 200 or 201.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/orders/:number

Auth: Owner customer JWT or X-Order-Token.

Request: None.

Response: {order,items,history,payments}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/orders/:number/return

Auth: Owner customer JWT or X-Order-Token.

Request: reason (5–2000 chars), reason_code?, items:[{product_id,quantity}]?, photos:[dataURI]? (max 3).

Response: 201 {success,id,ticket}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/orders/:number/returns/:id

Auth: Owner customer JWT or X-Order-Token.

Request: None.

Response: {return,evidence,history}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/orders/:number/returns/:id/evidence/:image

Auth: Owner customer JWT or X-Order-Token.

Request: None.

Response: Private WebP binary.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

## Payment

### POST /api/payments/verify

Auth: Owner customer JWT or X-Order-Token.

Request: order_number + owner credentials.

Response: {success,status}; status reloaded server-side.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### POST /api/payments/webhooks/:provider

Auth: Verified provider signature.

Request: Provider JSON + signature header.

Response: {success,status} or {success}.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.

### GET /api/payments/mock/:invoice

Auth: Public / optional customer JWT.

Request: None.

Response: Development instructions only; cannot mark paid.

Errors: 400 validation; 404 missing; 409 conflict; 401 authentication; 403 permissions/origin; 429 rate limit; 500 generic internal error.
