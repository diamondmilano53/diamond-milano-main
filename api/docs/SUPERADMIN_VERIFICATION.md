# Superadmin account management and backups

Verified locally on 11 December 2026. Journeys were derived from the request to test the backend, configure the two supplied accounts, let the superadmin create administrators, and restrict backups to the superadmin.

## Behavior verified

- The supplied superadmin and shop-owner credentials sign in through the shared account screen and open their respective dashboards. Passwords were hashed in PostgreSQL, and existing sessions were revoked. The supplied passwords are absent from application source and tests.
- Superadmin can create administrator, catalogue and order staff accounts. Creating or changing an account requires the acting administrator's current password.
- Newly created administrators can sign in. Password resets and disabling accounts revoke their previous sessions.
- Shop administrators cannot create administrators, edit another administrator, grant superadmin access, or download backups. Superadmin cannot change their own role or disable themselves through staff management.
- Backups require superadmin access, CSRF protection, an allowed origin and the current password. Downloads are rate limited, audited and removed from temporary storage after transfer.
- The browser downloaded a real PostgreSQL custom-format archive. An archive was restored into an isolated PostgreSQL database: 28 products, 163 variants and both requested accounts were verified. Only that temporary verification database was removed.
- Desktop and 390px mobile admin forms, account creation, separate staff permissions and the activity log passed browser checks. The wider browser suite also passed catalogue, shopping, checkout and responsive English/Arabic checks using isolated data.

## Test evidence

- RED: `node --test api/tests/staff.test.cjs` initially passed six tests and failed the two new tests for administrator creation and superadmin-only backups, before production changes.
- GREEN: `npm run test:backend` passed all 67 tests.
- GREEN after the live PostgreSQL connection fix: `node --experimental-test-coverage --test-coverage-include="**/services/storefront-staff.js" --test-coverage-include="**/services/storefront-backup.js" --test api/tests/staff.test.cjs api/tests/storefront-backup.test.cjs` passed all 11 tests. Combined changed-service coverage: 100% lines, 80.25% branches, 92.86% functions.
- GREEN: `npm test` passed the complete browser suite. An initial run exposed a relative-URL mistake in the added test helper; it was corrected and the suite rerun successfully.
- JavaScript syntax checks and `git diff --check` passed.
- Live login, permission, database download, browser download and PostgreSQL restore checks passed separately against the local store.

## Private artifacts and runtime

- Before-change database and panel-source snapshot: `var/backups/superadmin-before-20261211T114551Z/`.
- Current database archive, browser-downloaded archive, panel source and restore evidence: `var/backups/superadmin-current/`.
- Real-account walkthrough screenshots: `output/playwright/admin-validation/`.
- Isolated browser screenshots: `output/next-qa/`.
- The updated preview is available at `http://127.0.0.1:4196/account`, using the updated API on port 4195 and the existing storefront on port 4193. The original server restart was blocked by automatic approval review; its running API on port 4194 still needs a restart to load these source changes. A normal subsequent `npm start` uses the updated source.

No checkpoint commits were created: this shared checkout has no initial HEAD and already contains staged work from other ongoing tasks. No production deployment or full Next.js rebuild was performed; the changed admin files are served directly by Express. Database archives contain private account/customer records but exclude image files and server configuration; preserve those separately for a complete installation backup.
