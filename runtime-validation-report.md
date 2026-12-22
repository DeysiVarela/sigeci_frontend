# Runtime Validation Report

**Generated**: 2026-12-21
**Target**: SIGECI frontend

## Summary

| Step | Status | Exit Code | Details |
|---|---|---:|---|
| Frontend startup | PASS | 0 | `npm test` started Vite through Playwright `webServer`; the public login page loaded. |
| Production build | PASS | 0 | `npm run build` completed. Vite reported the existing large-bundle advisory. |
| E2E tests | PASS | 0 | 4 passed, 0 failed. Public and authenticated event flows completed. |
| Integration tests | PARTIAL | 0 | Frontend E2E exercised the backend API; Django event suite separately passed 15 tests. |

**Overall**: PASS — browser tooling, public flows and authenticated event flows passed.

## Environment

- Node.js: available (`v22.9.0`).
- Docker: unavailable; Docker is not required for the frontend-only browser checks executed here.
- Playwright Chromium: installed and available.
- E2E credentials/session: `.env.e2e` and `playwright/.auth/admin.json` are configured locally and ignored by Git.

## E2E Coverage

- Redirects unauthenticated access to the login page.
- Checks invalid email and required login fields.
- Authenticated event CRUD completed: create, update and delete.
- Event schedule generation and agenda detail visualization completed.

## Evidence

- Playwright HTML report: `playwright-report/index.html` (generated locally; ignored by Git).
- Screenshots/videos on failure: `test-results/` (generated locally; ignored by Git).
- Re-run with a local backend and test account as described in the README's Playwright section.
