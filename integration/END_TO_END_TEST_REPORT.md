# CampusOne AI — End-to-End & Integration Test Report

- **Backend Integration & MySQL Tests (`pytest -q`):** `22 passed, 1 warning in 6.08s` against isolated MySQL `8.0.46` (`campusone_ai_test`), covering auth, RBAC, complaint lifecycle, QR resolution, SLA extensions, repair evidence, student verification (`CONFIRM`/`REJECT`/`REOPEN`), and recurrence detection.
- **Live Gemini AI Smoke Test (`python -m scripts.live_ai_smoke`):** Passed (`Live Gemini classification verified: Water and plumbing`).
- **Live Server & Proxy Smoke Test (`scripts.smoke_test` + Vite proxy):**
  - `http://127.0.0.1:8000/api/v1/health` → `200 OK`
  - `http://127.0.0.1:8000/api/v1/health/ready` → `200 OK`
  - `http://127.0.0.1:5173/api/v1/health` (Vite proxy) → `200 OK`
- **Frontend Unit & UI Tests (`npm run test`):** `3 passed` in `tests/app.test.tsx`.
- **Browser E2E (Playwright):** Not executed in an automated headless browser run during this session; manual browser verification recommended for visual walkthrough of QR camera & print dialog.
