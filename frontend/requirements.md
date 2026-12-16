# Product Requirements — CampusOne AI Frontend

## User request and accepted direction

Create a complete, exportable React + TypeScript + Vite frontend in `frontend/` for a smart-campus application. Use the existing FastAPI backend; do not replace it, create another backend/database, or expose database/Gemini credentials. Develop as a Manus-managed website, with no public publishing requested. Visual identity follows a premium blue/indigo/teal campus operations SaaS system. Primary workflow: issue report → backend AI classification → department assignment → status tracking → resolution. Support English, Hindi and Gujarati, responsive/mobile-first layouts, keyboard and screen-reader accessibility, and meaningful low-bandwidth settings.

## Functional requirements

- Public pages: home, about, features, help/FAQ, login, registration, privacy draft, terms draft, and not found.
- Authentication UI: student-only registration, identity/password login, show/hide password, validation, in-memory access token, tab-scoped refresh restoration, logout, expired/unauthorized session handling, profile summary.
- Student area: dashboard, complaint submission, complaint list/details/history, status timeline, departments, and navigation to the planned campus modules.
- Complaint form must match current API request: `title`, `description`, `location`; include duplicate-submit prevention and an `Idempotency-Key`; render backend AI classification and manual-review details only when returned.
- Admin area must use only backend-provided overview/department/complaint values; do not fabricate analytics, schedules, emergency contacts, campus names or contacts.
- P1/P2 feature routes (lost-and-found, chat assistant, timetable, resources, campus directory, notifications, emergency, faculty and staff areas) must clearly identify their current backend dependency rather than reporting mock results as production.
- Shared services centralize base URL, bearer token, refresh coordination, error parsing and domain endpoint calls. Mock mode is explicit and off by default. API outages never switch to mock.
- Central i18n, accessibility controls (font scaling, theme/high contrast, reduced motion and low bandwidth), route-level lazy loading, metadata, and mobile navigation.
- Keep `frontend/` isolated from sibling backend code; provide run/build instructions and Antigravity integration handover.

## Current backend facts verified from source

Present: `/api/v1/health`, `/health/ready`; auth register/login/refresh/logout/me and users/me; complaint create/list/detail/history/status/assign; departments list; admin overview. Register accepts username/email/password (password length 12–128), login accepts identity/password, complaint create requires `title`, `description`, `location` and an `Idempotency-Key` request header of 8–80 characters. JWT access expires in 15 minutes; refresh token is JSON-based and rotated. Registration cannot choose role. Current roles/schema are simplified; admin is assigned outside public registration.

Not implemented by current backend handover: password change, profile update, complaint attachments/comments/feedback, staff membership, lost/found, chat, timetable, resource upload/download, campus directory/map, emergency contacts, notifications, complaint category filters and most analytics. Do not claim those are integrated.

## Quality constraints

Use semantic accessible controls; avoid invented institutional identity/partnerships/testimonials/numbers/schedules/emergency details; keep all API enums unchanged; never expose secrets; label demo-only records; never use localStorage as an application database or token vault; do not claim formal accessibility certification, live notification delivery, AI accuracy or verified campus data.

## Traceability status

| Requirement | Intended implementation | Verification status | Pending integration |
|---|---|---|---|
| Public responsive product surface | Public routes/layout, localized navigation, feature overview | IMPLEMENTED_NOT_TESTED until final checks | Backend not required |
| Registration/login/session/logout | FastAPI auth service and forms | BACKEND_DEPENDENT until API is live | CORS origin, MySQL-backed auth; HttpOnly refresh cookie recommended |
| Issue reporting and AI result | Validated form, idempotent API mutation, result panel | BACKEND_DEPENDENT | Live Gemini/MySQL behavior and attachment/pending-analysis contracts |
| Complaint list/details/history/status | Query-backed pages and exact enum labels | BACKEND_DEPENDENT | API/DB live; filter/search/pagination extensions if wanted |
| Admin complaint overview | Backend-provided total/status aggregates | BACKEND_DEPENDENT | Live admin role and endpoint verification |
| Faculty/staff permissions | Role-aware shells and explicit unavailable state | BACKEND_DEPENDENT | Role/membership authorization contract |
| Lost-and-found, assistant, timetable, resources, campus, emergency, notifications | Route-ready explanatory states; demo fixture isolated if used | BACKEND_DEPENDENT / NOT_IMPLEMENTED | Corresponding FastAPI endpoints/schemas/permissions |
| English/Hindi/Gujarati and accessibility settings | Central dictionaries and persistent preferences/settings controls | IMPLEMENTED_NOT_TESTED until manual review | Optional profile-language sync endpoint currently absent |
| Low-bandwidth behavior | Disable motion, remote media/maps and unnecessary refresh | IMPLEMENTED_NOT_TESTED until browser review | None for client behavior |
| SEO/private routes | Metadata, route map, robots/sitemap | IMPLEMENTED_NOT_TESTED | Static prerender/SSR and deployment route/404 behavior |
| Build and type checks | npm build/typecheck | Not yet run | Dependency install/runtime availability |

This matrix must be updated with the actual test outcomes before delivery; an untested item must not be described as tested.