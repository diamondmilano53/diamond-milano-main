# Verification — 2026-12-10

This refresh was created from the previously delivered standalone archive. Its SHA-256 matched the recorded original export: `f439c66674e306284ff1f9cd098d3adda6cd68ea67f67d304b8cdaa7d348cd1c`.

All new files, dependencies, code analysis, temporary database data and deliverables were created on D:, outside the original project. The old archive and original project files were not changed. No Git staging, commit, push or deployment commands were used. No live store, production database, payment provider or Cloudinary calls were made.

| Check | Result |
|---|---|
| Fresh isolated dependency installation using package lock | PASS |
| API/security/portability test suite | 36 passed; 0 failed |
| Independent CLI migration on new local PostgreSQL engine | PASS |
| First-admin CLI with newly generated test password | PASS |
| Optional fictional demo seed | PASS |
| Standalone server startup | PASS |
| Health and public catalogue HTTP calls | PASS |
| Admin login/protected products HTTP calls | PASS |
| Customer registration/protected account HTTP calls | PASS |
| Category-based recommendation ordering | PASS |
| English-only size/pack variants without colour | PASS |
| Variant checkout, purchase snapshots and stock reservation | PASS |
| Configurable public/private hardware specifications | PASS |

Database tests used isolated PGlite, an embedded PostgreSQL engine, not the original store's database. Tests use MockPaymentProvider and mock media; no real gateway invoice/refund or external upload was created. **CLOUDINARY LIVE TEST NOT RUN.** Real payment gateway certification not performed. Dependency vulnerability audit was not rerun for this refresh; this is not an independent penetration-test certificate.

Local Graphify structural analysis covered only application JavaScript; no credentials, data dumps, archives or dependencies were indexed. Some inline middleware/export modules yielded no symbols, so the graph is not a complete security proof. Relevant source was read directly before editing. The graph/cache remains outside the ZIP.

The deliverable contains source code, safe configuration examples, schema, optional fictional seed code, tests and documentation. node_modules, runtime .env files, installed test accounts, test databases, logs, graph output and temporary/build files are excluded. See the adjacent release JSON for the ZIP checksum and content-scan result.
