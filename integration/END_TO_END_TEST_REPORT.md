# CampusOne AI — End-to-End & Integration Test Report

- **Backend Integration & MySQL Tests (`pytest -q`):** `22 passed, 1 warning in 6.08s` against isolated MySQL `8.0.46` (`campusone_ai_test`).
- **Live Gemini AI Smoke Test (`python -m scripts.live_ai_smoke`):** Passed (`Live Gemini classification verified: Water and plumbing`).
- **Background Scheduler (`process_escalations`):** Verified with isolated overdue complaint (`Run 1 processed: 1 Escalation created: True Level: 1`).
- **Frontend Unit & UI Tests (`npm run test`):** `3 passed` in `tests/app.test.tsx`.
- **Playwright Browser E2E (`e2e_verify.mjs` against live `127.0.0.1:5173` + `127.0.0.1:8000`):**
  - **Responsive Viewports:** Tested `320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`, `1920px` (fixed initial `320–390px` horizontal overflow via `overflow-x: clip` and `min-width: 0`).
  - **Public Pages:** `/features`, `/about`, `/help`, `/privacy`, `/terms` all rendered with valid `<h1>` and `0` console/page errors.
  - **Multilingual (`hi`, `gu`, `en`) & Accessibility (`dark`, `contrast`, `light`):** All verified live in browser.
  - **Authenticated Flows:** Verified `demo_student` login → `/app` → all 10 student/campus routes, and `demo_admin` login → `/admin` → `/admin/intelligence` (all 4 tabs: `QR management`, `SLA & escalations`, `Pending verification`, `Recurring intelligence`) with `0` page errors.
