# Runtime Validation Report

**Generated**: 2026-12-21
**Target**: SIGECI frontend

## Summary

| Step | Status | Exit Code | Details |
|---|---|---:|---|
| Frontend startup | PASS | 0 | `npm test` started Vite through Playwright `webServer`; the public login page loaded. |
| Production build | PASS | 0 | `npm run build` completed. Vite reported the existing large-bundle advisory. |
| E2E tests | PARTIAL | 0 | 2 passed, 2 skipped, 0 failed. Authenticated event and schedule flows require local credentials and a saved session. |
| Integration tests | UNVERIFIED | n/a | Backend/database behavior was not exercised in this run. |

**Overall**: PARTIAL — browser tooling and public flows passed; authenticated flows await a configured local test account and session.

## Environment

- Node.js: available (`v22.9.0`).
- Docker: unavailable; Docker is not required for the frontend-only browser checks executed here.
- Playwright Chromium: installed and available.
- E2E credentials/session: `.env.e2e` and `playwright/.auth/admin.json` were absent, so authenticated tests were skipped.

## E2E Coverage

- Redirects unauthenticated access to the login page.
- Checks invalid email and required login fields.
- Authenticated event CRUD and event schedule generation/visualization are implemented but were not executed.

## Evidence

- Playwright HTML report: `playwright-report/index.html` (generated locally; ignored by Git).
- Screenshots/videos on failure: `test-results/` (generated locally; ignored by Git).
- Re-run with a local backend and test account as described in the README's Playwright section.
