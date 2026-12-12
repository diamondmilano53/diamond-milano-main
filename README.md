# Diamond Milano

Next.js, TypeScript and Tailwind CSS watch store connected to the supplied Express/PostgreSQL retail backend in `api/`.

The reviewed catalogue contains **28 numbered models and 172 listed colour SKUs**. The women’s collection has 119 finishes and the men’s collection has 53. Two additional inventory records are unlisted pending model identification. Every design has an AI editorial model image and magazine story. Every colour has its own source-photo gallery, dial/bracelet close-ups and annotated information panel. A genuine rear photo can be assigned per colour. The current studio hero is at `web/public/hero-studio-v2.webp`; its source and generation brief are retained in `assets/editorial/hero-studio-v2.*`. The store uses Manrope typography, floating capsule navigation and a mobile navigation dock. Each collection card opens its own finish. A card with a matching wrist photograph reveals that finish’s product image on hover or keyboard focus.

## Run locally

Requires Node.js 22+, PostgreSQL 18 and Python 3.10+ for the Windows database helper. Install once:

```powershell
npm ci
npm --prefix api ci
npm --prefix web ci
python scripts/configure_reused_backend.py
npm run build
npm start
```

`npm start` starts the dedicated PostgreSQL cluster if configured, applies migrations and the one-time import, then runs the backend on loopback port 4194 and Next.js on 4193. `npm run dev` uses Next.js development mode. Existing PostgreSQL services and the old SQLite database are untouched.

- Store: http://127.0.0.1:4193/
- Dashboard: http://127.0.0.1:4193/admin

Use `/account` for both customers and administrators. Run `npm --prefix api run provision-admins` once to create Evolix Admin and Diamond Milano Admin. Initial passwords are generated individually and written to ignored `var/admin-access.txt`; existing accounts and passwords are left unchanged. Change each password in My account. Passwords accept any nonblank value and preserve spaces; new hashes prehash with SHA-256 before bcrypt to handle long passwords safely. Keep both `var/admin-access.txt` and `api/.env` private. For another database installation, configure that file using `api/.env.example` and keep `RETAIL_API_ORIGIN` consistent at Next.js build and runtime.

## Manage the catalogue

The dashboard manages products/colours, listing switches, KWD prices to three decimals, stock, English/Arabic copy, collections/style tags, confirmed specifications, gallery upload/reorder, editorial images and per-colour A+ copy/crops/dial/bracelet/rear images. Uploads accept decoded JPEG/PNG/WebP up to 4 MB, strip metadata and deduplicate by content hash.

Edits update the supplied backend’s native products, product_variants and product_images tables. Refresh the storefront to load changes. Existing colour SKUs and URLs stay fixed; unlist an old colour instead of deleting its reference.

All product definitions are in **web/src/data/products.json**. It seeds a new database once; afterwards the database is authoritative so dashboard edits survive builds and restarts.

```powershell
npm run catalogue:pull
# Edit web/src/data/products.json
npm run catalogue:push
```

Pull saves current dashboard products to that file and keeps its previous version as products.json.bak. Push validates and applies the listed products’ settings, including prices and listing states, without deleting other products. Pull before editing to preserve recent dashboard changes. Products save atomically one at a time. Add new images through the dashboard first. JSON is a catalogue copy, not a complete database/image backup.

Technical specifications are published only from exact-SKU verified records in `config/catalogue-specifications.json`. A dial marking, photograph, model name or original luxury-brand specification does not verify the movement or construction. The public filters use verified values on the individual finish. The existing dashboard keeps its price, stock, listing and image controls; its legacy model-level specification fields alone are not verification records. See [the public content cleanup handover](docs/public-content-cleanup.md) for the supplier and photography checklists.

## Checkout and accounts

Sticky mega menu, search, filters/sorting/count, colour selection, zoom, stacked editorial panels, wishlist, four-watch comparison and cart work on desktop and phones. Browser storage contains only cart references, wishlist, comparison and language.

**Checkout places an actual order request:** it validates contact/delivery details, saves the order in PostgreSQL and prepares a WhatsApp message for the customer to review and send. There is no demo checkout branch. Opening WhatsApp does not verify sending or payment. Contact/WhatsApp: +965 9553 6453. Secondary WhatsApp: +91 87190 75552. Store settings controls these numbers.

Requests start awaiting-whatsapp and do not reserve stock. Prices are resolved on the server. Explicitly marking payment reserves stock once and records a manual payment; an unpriced request requires a final quote first. Fulfilment requires payment. Deleting a request redacts customer details while retaining anonymous financial records. Signed-in customers see their own requests. Guest requests remain with the store.

Accounts use the supplied backend authentication. Owner sessions use HttpOnly/SameSite cookies, CSRF protection, roles and rate limits. Newsletter consent is saved for owner export; no emails are automatically sent.

## Verification

```powershell
npm run lint
npm run test:backend
npm test
npm run build
```

The backend tests use isolated PGlite databases. Browser tests start a separate backend and Next.js instance and verify categories, hover, filters, A+, cart/wishlist/comparison, actual checkout, WhatsApp/accounts, dashboard edits and responsive English/Arabic layouts. Test owners and orders never enter the real store. Chrome is used by default; set BROWSER_PATH for another installation. Screenshots go to output/next-qa/.

## Backups and hosting

### Render, Cloudflare Workers and R2

The deployed storefront is https://diamond-milano.diamondmilano53.workers.dev.
Customers and administrators sign in at `/account`. The API health endpoint is
https://diamond-milano-api.onrender.com/api/health.

`render.yaml` defines the free API service and automatic deployments from `main`.
Connect the Render account's GitHub deployment credentials to this repository
once so pushes can start builds.
Connect its `DATABASE_URL` secret to the dedicated Neon PostgreSQL database.
Use Neon's direct connection URL with TLS enabled so startup advisory locks keep
the same PostgreSQL session. Configure `ALLOWED_ORIGINS`
with the exact public Cloudflare origin, including HTTPS and excluding a trailing slash.

Create the Standard R2 bucket `diamond-milano-images`. Set the same random
`R2_GATEWAY_SECRET` in Render's environment and as a Cloudflare Worker secret.
Render writes images through the Worker's authenticated `/__media/` service
and its private R2 binding. Startup synchronizes the 450 public store images
and uploads only changed objects. Dashboard uploads also go to R2.
Return evidence and customer details stay in PostgreSQL.

Connect Cloudflare Workers Builds to this GitHub repository and the `main` branch.
Use the repository root, build command `npm run build`, and deploy command
`npx wrangler deploy`. The root build installs the frontend dependencies, builds
OpenNext, and generates a root deployment manifest from `web/wrangler.jsonc`.
That canonical configuration contains the public Render origin used by both
the build and the Worker's runtime.
The Worker serves watch images through its private R2 binding and proxies
`/api`, `/admin` and other media requests to Render using the storefront origin.
Cloudflare static assets exclude the 450 images held in R2.

After the initial account connections, a normal `git push origin main` triggers
both hosting builds. Database migrations and the first catalogue import run
automatically. Existing database products, customer accounts, prices and orders
survive redeploys. JSON catalogue edits need the explicit catalogue push described
above after initial import.

Render generates the two first-login secrets `INITIAL_EVOLIX_PASSWORD` and
`INITIAL_MILANO_PASSWORD`. Retrieve them privately in Render's environment settings,
sign in at `/account` as `evolix` or `diamondmilano`, and change the passwords
in My account. Startup leaves existing administrator passwords in place.
Keep database credentials, the R2 service secret, session secrets and first-login passwords
in the hosting dashboards' secret fields.

Run `npm run test:cloudflare` to check image and API routing, and
`npm --prefix web run build:cloudflare` to create the Worker bundle.
The provider account connections, bucket activation and live URLs are configured
in their dashboards.

Use PostgreSQL pg_dump and privately copy var/retail-media, assets, web/public/catalogue, web/src/data/products.json and api/.env. Verify backup restoration. Dashboard JSON exports contain customer details and must remain private.

Production requires a Node.js host, persistent PostgreSQL and persistent image storage. Use HTTPS, NODE_ENV=production, exact frontend origins and fresh secrets. Proxy /api, /media and /admin through the frontend. Provision the owner accounts before the HTTP server starts. Payment stays manual WhatsApp.

Legacy build.py, serve.py, backend.py, src, dist and exports describe the old static/Python version and are retained as reference. The old Netlify and Sites manifests stay local and are excluded from Git. They are not the new deployment target. Publishing the old static folder does not provide the new dashboard or persistent orders.

Owned source photos are in assets/catalogue; AI editorial photos and briefs are in assets/editorial. Thirty-six exact source duplicates were excluded. Organized Drive copies preserve the original folders: https://drive.google.com/drive/folders/1zDgAESXIEui7LoYdl1fF0hkfRLg4lgDP.

The supplied backend’s original integrity manifest in api/docs is retained as ZIP provenance. This integration adds the storefront adapter, local media, manual WhatsApp requests and migrations; it does not claim byte-identical source.


## Administrators and staff

One shared `/account` screen routes credentials to the appropriate account:

- `/admin/evolix`: Evolix Admin, with all store controls, staff access and activity log.
- `/admin/diamond-milano`: Diamond Milano Admin, with catalogue, orders, images, settings and staff access.
- `/admin/catalogue-staff`: staff access to products, prices, stock, categories, brands and images.
- `/admin/order-staff`: staff access to order requests, customer records, returns and payment/fulfilment updates.

Superadmin access is protected from staff edits. Evolix Admin can create, reset, disable or change the role of shop administrators and catalogue/order staff in **Users & staff**. Shop administrators can manage catalogue/order staff only. Enter an account name, username or email, role, new password and your own current password, then choose **Create account**. Changes revoke affected sessions and are audited. Existing internal role codes remain compatible with the supplied API. Only main administrators can redact customer order details.

Only Evolix Admin has the **Backups** page. Confirm your current password to download a PostgreSQL custom-format database archive; restore it with PostgreSQL `pg_restore`. The server needs a compatible `pg_dump` on PATH, or `PG_DUMP_PATH` pointing to its executable (the local Windows default is PostgreSQL 18). Backup requests require a valid admin session, allowed origin and CSRF token, and are rate limited and audited. Temporary archives are deleted after transfer. The catalogue/orders JSON copy is also restricted to the superadmin. Database archives include account password hashes and customer records; keep them private. Copy local media, source assets and server configuration separately for a complete installation backup.

Customer signup asks for email and a nonblank password, then full name, international mobile number and delivery address. Details are stored in the backend and reused at checkout without saving personal data in browser localStorage. Public signup always creates a customer and cannot grant admin access. Cookies are HttpOnly; admin writes require a CSRF token and allowed origin.

`npm run test:mobile` runs isolated Chrome touch checks at 320, 360, 390, 430, 768 and landscape 844px, including customer modals, navigation focus, form widths, tap targets, order-note updates and per-colour price saves. Reports and screenshots are written to ignored `output/playwright/`.

`npm test` checks the real catalogue, shopping, shared signup/profile/sign-in, two admin views, staff permissions, mobile layouts and Arabic. `npm run test:backend` covers password handling, customer isolation, escalation prevention, session revocation and payment safety. The 3D showroom remains removed; the footer logo reveal is retained.

Main admin provisioning runs on the server through the CLI. Public dashboard setup is disabled in production. The original `create-admin` command remains for first-account recovery in an empty installation; do not run it before two-account provisioning.

## Store control panel

The admin uses the user-owned Mikyaj panel's sidebar, light/dark theme, dashboard cards, tables, search and mobile drawer, with Diamond Milano branding. The watch editor manages colour SKUs and A+ galleries. Home and Listing count show listed colours, recorded units and SKUs awaiting a quantity. Main administrators can manage products, bulk availability, category/brand content, guests and registered buyers, discounts, home content/banners, image uploads, settings, analytics and staff. Customer and payment data come from this store's database.

Checkout saves the order and full customer/delivery details before showing the WhatsApp message. Customers includes guest checkout buyers grouped by phone, without creating an account for them. Opening WhatsApp never marks an order sent or paid; the owner records confirmed payment separately. Redacting an order removes its guest contact details from Customers too.

Home content and banner image changes apply on storefront refresh. Anonymous page counts are disabled initially, can be enabled in Page visit, respect DNT/GPC, exclude query strings and personal contact details, and expire after 90 days. The source store's accounts, orders, analytics scripts and tracking data are not imported.

## Git source

The repository covers the project root, including web and api. The earlier automatically created Next.js scaffold Git metadata was preserved in the ignored output/git-backups folder. Private .env files, databases, uploads, dependencies, generated builds, test output and the removed showroom archive are excluded. Configure the repository remote before pushing.

# diamond-milano-main
