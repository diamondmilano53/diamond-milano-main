# Complete route inventory

## Public

- `GET /api/health`
- `GET /api/products`
- `GET /api/products/:slug`
- `GET /api/categories`
- `GET /api/brands`
- `GET /api/search`
- `GET /api/settings`
- `GET /api/recommendations`

## Customer

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/account/me`
- `PATCH /api/account/me`
- `GET /api/account/addresses`
- `POST /api/account/addresses`
- `PATCH /api/account/addresses/:id`
- `DELETE /api/account/addresses/:id`
- `GET /api/account/orders`
- `GET /api/account/orders/:number`

## Admin

- `POST /api/admin/auth/login`
- `GET /api/admin/auth/me`
- `POST /api/admin/auth/logout`
- `GET /api/admin/dashboard`
- `GET /api/admin/reports`
- `GET /api/admin/products`
- `GET /api/admin/products/:id`
- `POST /api/admin/products`
- `PUT /api/admin/products/:id`
- `POST /api/admin/products/:id/live`
- `POST /api/admin/products/:id/unlist`
- `POST /api/admin/products/:id/out-of-stock`
- `POST /api/admin/products/:id/in-stock`
- `POST /api/admin/products/:id/archive`
- `POST /api/admin/products/:id/restore`
- `POST /api/admin/products/bulk`
- `GET /api/admin/product-views`
- `POST /api/admin/product-views`
- `DELETE /api/admin/product-views/:id`
- `GET /api/admin/categories`
- `POST /api/admin/categories`
- `PUT /api/admin/categories/:id`
- `POST /api/admin/categories/:id/archive`
- `GET /api/admin/brands`
- `POST /api/admin/brands`
- `PUT /api/admin/brands/:id`
- `POST /api/admin/brands/:id/archive`
- `GET /api/admin/products/:id/variants`
- `PUT /api/admin/products/:id/variants`
- `POST /api/admin/products/:id/variants`
- `PUT /api/admin/products/:id/variants/:variant`
- `GET /api/admin/product-fields`
- `PUT /api/admin/settings/product-fields`
- `GET /api/admin/customers`
- `GET /api/admin/customers/:id`
- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `PATCH /api/admin/orders/:id/status`
- `GET /api/admin/offers`
- `POST /api/admin/offers`
- `PATCH /api/admin/offers/:id`
- `POST /api/admin/offers/:id/activate`
- `POST /api/admin/offers/:id/deactivate`
- `GET /api/admin/discounts`
- `POST /api/admin/discounts`
- `PUT /api/admin/discounts/:id`
- `PATCH /api/admin/discounts/:id`
- `DELETE /api/admin/discounts/:id`
- `GET /api/admin/settings`
- `PATCH /api/admin/settings`
- `POST /api/admin/images`
- `GET /api/admin/media`
- `DELETE /api/admin/media/:id`
- `GET /api/admin/payments`
- `GET /api/admin/payments/config`
- `POST /api/admin/payments/mock/:invoice`
- `POST /api/admin/payments/:id/reconcile`
- `GET /api/admin/refunds`
- `POST /api/admin/orders/:number/refunds`
- `GET /api/admin/returns`
- `GET /api/admin/returns/:id`
- `GET /api/admin/returns/:id/evidence/:image`
- `PATCH /api/admin/returns/:id`
- `GET /api/admin/orders/:number/cash`
- `POST /api/admin/orders/:number/cash`

## Commerce

- `POST /api/cart/quote`
- `POST /api/checkout`
- `GET /api/orders/:number`
- `POST /api/orders/:number/return`
- `GET /api/orders/:number/returns/:id`
- `GET /api/orders/:number/returns/:id/evidence/:image`

## Payment

- `POST /api/payments/verify`
- `POST /api/payments/webhooks/:provider`
- `GET /api/payments/mock/:invoice`
