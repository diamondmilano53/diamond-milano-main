# Full source for a separate store

This is a standalone **retail e-commerce API backend**, not a connection to the original store. All application code, database migrations, tests, package lockfile and integration documentation are included. No frontend or visual admin dashboard is bundled; connect your own storefront and admin UI to these APIs.

## What can be reused

- Products, categories, brands, multiple images and stock tracking for any retail catalogue.
- Named options for sizes, pack sizes, models or colours. A colour and Arabic translation are optional. Each option has its own stock; options currently share the parent product's price.
- Configurable product specifications through custom fields: material, capacity, model number or other category-specific data. Only fields marked public are returned publicly.
- Admin authentication/roles, customer accounts, addresses, checkout, orders, fulfilment history, returns, refunds, offers/discounts and reporting APIs.
- Configurable store identity, currency/decimal precision, country, delivery charges, free-delivery threshold, basic tax rate, contact details and social links.
- Category-based recommendations with store-controlled priorities. No makeup/skincare recommendation map or original catalogue is bundled.
- Storage and payment interfaces with Cloudinary, mock payments and an optional MyFatoorah adapter. Another gateway requires a server-side adapter; the frontend never receives secret keys.

This is a general retail starter. Subscriptions, digital licensing, bookings, multi-vendor settlement, per-variant pricing, batch expiry and weight-based inventory are not implemented. Additional languages beyond the existing English/Arabic content fields need a localization extension. No automatic regional tax compliance or carrier integration is implied.

## Install independently

Extract this ZIP into the **new project**, outside the original store folder. Use Node.js 22+ and a new PostgreSQL database with a dedicated database user. Do not reuse the original store's environment file, database connection, auth secrets, cloud-media account/folder, payment keys or deployment service.

```powershell
cd .\reusable-ecommerce-backend
npm ci
Copy-Item .env.example .env
createdb new_store_dev
notepad .env
```

Configure these values in the **new** `.env`:

```dotenv
ECOMMERCE_CONFIG_ACK=true
# Set to YOUR new database connection; no working credentials are supplied.
DATABASE_URL=
PORT=4000
PUBLIC_API_URL=http://localhost:4000
FRONTEND_URL=http://localhost:5173
ALLOWED_ORIGINS=http://localhost:5173
STORE_NAME=Your New Store
# Example only: choose your currency, precision and country before accepting orders.
STORE_CURRENCY=USD
CURRENCY_DECIMALS=2
STORE_COUNTRY=
ADMIN_JWT_SECRET=
CUSTOMER_JWT_SECRET=
ORDER_TRACKING_SECRET=
PAYMENT_PROVIDER=mock
PAYMENT_MODE=test
```

Generate a **different value for each** of the three secrets:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

For images configure your **new** Cloudinary credentials and a new folder. The default cloudinary adapter will not upload until you configure it. MEDIA_PROVIDER=mock can be used in local tests; it returns synthetic image URLs and is not an image-hosting service.

```powershell
npm run migrate
npm run create-admin
npm test
npm start
```

The create-admin script prompts for your name, email and hidden password. There is no default admin. Health: `http://localhost:4000/api/health`. Optional `npm run seed:demo` creates fictional sample catalogue records, never original products or customer data.

## Connect the other frontend

Set its API base to **your new backend**, for example:

```js
const API_BASE = 'http://localhost:4000/api';
const response = await fetch(`${API_BASE}/products`);
if (!response.ok) throw new Error('Products could not load');
const {products} = await response.json();
```

Read FRONTEND_INTEGRATION.md for login, admin JWT, image upload, checkout and order-tracking examples. Its example port 3000 can be replaced with your chosen port 4000. Configure ALLOWED_ORIGINS to your actual new frontend origin. Backend changes are not necessary simply to add different categories or products.

Use the admin category/brand APIs to create your catalogue. Use `/api/admin/settings/product-fields` to define specifications, then product `custom_fields` to store them. See ADMIN_API_REFERENCE.md and DATABASE_SCHEMA.md for complete definitions. `/api/admin/dashboard` returns metrics; build or connect your own admin screen to display them.

## Keep the stores separate

- A separate backend service, database/user, JWT/tracking secrets and media folder/account.
- Your own payment credentials and callback/webhook URLs, tested before live checkout.
- A separate repository/deployment: no scripts in this package deploy, push to Git or change the original website.
- Never run these migrations against an existing production store database.

All verification for this refresh used local isolated PostgreSQL and mock payments/media. Real gateway and Cloudinary live tests were not performed. A new production project still needs its own gateway certification and operational setup. No original source files, products, customers, orders, production assets or live settings were changed.
