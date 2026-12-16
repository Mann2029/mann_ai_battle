# CampusOne AI — Frontend Design & Integration Audit

## 1. Current Design Status
- **Theme:** Light-first tokens existed partially, but `src/styles/app.css` was a 16-line minified stylesheet with a **dark** hero section (`#121d36`), **dark** sidebar (`#18243e`), and **dark** footer (`#121d36`). Tailwind CSS (`tailwind.config.ts`) was configured but `@tailwind` directives were not imported in `app.css`.
- **Typography:** `DM Sans` and `Space Grotesk` loaded via Google Fonts; missing regional font fallbacks (`Noto Sans Devanagari`, `Noto Sans Gujarati`) for Hindi and Gujarati.
- **3D & Motion:** No 3D campus visualization, no centralized motion system (`motion` not installed), no animated bento grid, and no animated complaint lifecycle showcase.

## 2. Existing Functionality & Classification
| Area / File | Classification | Notes |
| --- | --- | --- |
| `src/services/api.ts`, `authService.ts`, `Context` | **PRESERVE** | JWT bearer + sessionStorage refresh token, envelope parsing, i18n `Accept-Language`, idempotency keys. |
| `src/App.tsx`, `ProtectedRoute.tsx` | **PRESERVE** | Lazy-loaded routes, role guards (`STUDENT`, `FACULTY`, `DEPARTMENT_STAFF`, `ADMIN`). |
| `src/pages/public/HomePage.tsx` | **VISUALLY_UPGRADE** | Upgrade to CampusOne Intelligence — Light Edition with 3D campus hero, animated bento grid, animated complaint lifecycle, role overview, FAQ. |
| `src/layouts/PublicLayout.tsx` | **VISUALLY_UPGRADE** | Upgrade to floating translucent white glass navbar & light-themed footer. |
| `src/layouts/DashboardLayout.tsx` | **VISUALLY_UPGRADE** | Upgrade dark sidebar (`#18243e`) to clean white sidebar with soft borders, collapsible desktop mode, mobile drawer & bottom nav. |
| `src/pages/student/DashboardPage.tsx` | **VISUALLY_UPGRADE** | Apply light-first design tokens, staggered card animations, clear KPIs & quick actions. |
| `src/pages/RolePages.tsx` | **VISUALLY_UPGRADE + FUNCTIONALLY_FIX** | Preserve Recharts analytics & role dashboards; add SLA/escalation & pending verification visibility for Staff/Admin. |
| `src/pages/student/ComplaintPages.tsx` | **VISUALLY_UPGRADE + FUNCTIONALLY_FIX** | Integrate QR location prefill (`location_id`), SLA deadline/escalation display, repair evidence upload, and student verification (`CONFIRM`/`REJECT`/`REOPEN`). |
| `src/components/MaintenanceIntelligence.tsx` | **FUNCTIONALLY_FIX + VISUALLY_UPGRADE** | Currently a static preview with `ContractNotice` placeholders. Wire to real FastAPI endpoints: QR resolve/manage, SLA policies & escalations, repair evidence/verification, recurring issues & recommendations. |
| `src/pages/CampusPages.tsx`, `AuthPages.tsx`, `InfoPages.tsx` | **VISUALLY_UPGRADE** | Ensure consistent light-first styling across Lost & Found, AI Assistant, Timetable, Resources, Directory, Emergency, Notifications, Settings, Login, Register. |
| `src/types/api.ts` | **FUNCTIONALLY_FIX** | Extend `Complaint`, `Attachment`, and add types for `LocationQR`, `SLAPolicy`, `Escalation`, `DeadlineHistory`, `Verification`, `RecurringGroup`, `Recommendation`. |
| `tests/` | **MISSING** | `tests/` directory is empty (`vitest run` exited with code 1). Add Vitest setup + regression/accessibility/integration tests. |

## 3. Existing Dependencies & Baseline
- **Package Manager:** `npm@11.17.0` with `package-lock.json`.
- **Core Stack:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.0.7`, Tailwind CSS `3.4.17`, React Router `6.28.1`, TanStack Query `5.62.11`, Recharts `2.15.0`, Lucide React `0.468.0`, i18next `24.2.1`.
- **Baseline Check:**
  - `npm run typecheck`: Passed (0 errors).
  - `npm run build`: Passed (`vite build` succeeded in 6.64s; non-blocking warning about `api.ts` mixed static/dynamic import).
  - `npm run test`: Failed (No test files found in `tests/`).
  - `backend/scripts/verify_environment.py`: Passed (`MySQL: 8.0.46`, `Migration: 0003`, `Python: 3.12.0`, `AI configured: True model: gemini-3.5-flash-lite`).

## 4. Account Migration & Recovery Issues Found
1. Missing `frontend/.env` (only `.env.example` present).
2. Leftover temporary file `src/types/.manus-25b9bb24ee13d07a1263465c999db7a6.tmp`.
3. `frontend/tests/setup.ts` referenced by `vitest.config.ts` was missing.
4. `frontend/src/styles/app.css` was minified and missing styles for `MaintenanceIntelligence` and several subpages.

## 5. Proposed Improvements & Priorities
1. **Phase 1 (Foundation):** Create `frontend/.env`, remove `.tmp` file, install React-18-compatible `motion`, `three`, `@types/three`, `@react-three/fiber@^8`, `@react-three/drei@^9`, `jsqr`. Centralize CampusOne Intelligence — Light Edition design tokens (`#FFFFFF`, `#F8FAFC`, `#EFF6FF`, `#F5F3FF`, `#ECFDF5`, `#2563EB`, `#7C3AED`, `#0F172A`) and restore readable, well-structured CSS + Tailwind integration.
2. **Phase 2 (Backend Integration):** Add typed services for QR reporting/management, SLA policies, escalations, deadline extensions, repair evidence upload, student verification, and recurring issue analytics/recommendations. Update `ComplaintPages.tsx` and `MaintenanceIntelligence.tsx` to use live backend endpoints.
3. **Phase 3 (Homepage & 3D):** Build lazy-loaded interactive 3D Smart Campus hero (`@react-three/fiber` + `@react-three/drei`) with static SVG fallback for WebGL-unavailable / reduced-motion / low-bandwidth modes, animated bento grid, and animated complaint lifecycle showcase.
4. **Phase 4 (Dashboards, i18n, A11y & Tests):** Upgrade all role dashboards to light-first design, update `en.json` / `hi.json` / `gu.json` for all new UI strings, add Vitest unit/component tests, and verify with live FastAPI + MySQL backend.
