# Aiven PostgreSQL migration

Do not replace the live DATABASE_URL with an empty database. The application's
first-start catalogue importer is not a migration of the current store: it cannot
recreate current customer/order/staff records or later catalogue edits.

## Current prerequisites

- Aiven PostgreSQL service connection details and its project CA certificate.
  Store these in a private local file outside Git. No paid plan is authorized.
- Read access to the current Neon database for a fresh export. Error 53000 still
  blocks connections and pg_dump. Older local backups are not a current export.
- Existing Render environment values retained, especially staff/customer JWT,
  order-tracking and push keys, R2 gateway settings, origins and contact settings.
  Changing those is not part of the migration.

Private connection-file format (replace placeholders locally, not in chat):

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@AIVEN_HOST:PORT/defaultdb
DATABASE_SSL=true
DATABASE_SSL_CA_FILE=./ca.pem
```

The app supports either DATABASE_SSL_CA (PEM contents, appropriate for Render)
or DATABASE_SSL_CA_FILE (path on that host), never both. Certificate and hostname
verification stay enabled. URI sslmode flags cannot override the explicit CA.
The existing admin pg_dump flow uses the same CA with verify-full.

## Transfer and verification

1. Verify the target hostname, PostgreSQL version, permitted extensions, available
   storage, plan and network access. Confirm the target application schema is empty.
2. Restore access to the source and stop source writes for the final export.
   Do not accept checkout or staff writes in two databases at once. Preserve the
   original source and its settings for rollback.
3. Take a fresh custom-format pg_dump with --no-owner --no-acl. Pass passwords
   through the child environment, never shell arguments or committed files.
   Use PostgreSQL client tools compatible with the source server version.
4. Record a read-only audit of the frozen source. The audit hashes complete rows
   inside PostgreSQL, returning only counts and digests; it does not dump personal
   data into console output. Output files must be private and must not be committed.

   ```powershell
   node api/scripts/database-migration-audit.cjs --connection-file PRIVATE_SOURCE_ENV --output PRIVATE_SOURCE_REPORT
   ```

5. Restore to the confirmed empty Aiven database with pg_restore --exit-on-error
   --single-transaction --no-owner --no-acl --no-comments. Do not use --clean or
   drop existing records. Inspect unsupported extension/ownership errors rather
   than hiding restore failures. Run ANALYZE after a successful restore.
6. Audit the restored target with its private connection file and compare every
   table count/digest, columns, constraints and sequence values. Check migration
   history, exact SKU IDs/photos/prices/stock, saved customer addresses, staff roles
   and password hashes, order numbers/items, payments, statuses, audit and push
   records. Retain the source and dump until the migration is accepted.
7. Only after successful reconciliation, update Render DATABASE_URL,
   DATABASE_SSL=true and the Aiven DATABASE_SSL_CA PEM. Remove any obsolete CA-file
   variable and deploy the tested revision including b38405f traffic fixes.
8. Verify /api/health, anonymous catalogue cache reuse, EN/AR exact-finish pages,
   existing authorized admin access and read-only order/invoice data. Do not create
   live test orders or send notifications/messages to uninvolved staff. Run paid
   and delivery regression tests against an isolated database only.

## Rollback

Before the first write on Aiven, restore the previous Render DB settings and
deployment if necessary; the old source must be usable. Once Aiven accepts new
writes, do not switch to an old snapshot and lose them. Freeze writes and reconcile
or migrate the new records back before a rollback. Do not delete Neon or any backup
as part of the cutover.

Reference documentation:
- https://aiven.io/docs/products/postgresql/howto/connect-node
- https://aiven.io/docs/products/postgresql/howto/migrate-pg-dump-restore
