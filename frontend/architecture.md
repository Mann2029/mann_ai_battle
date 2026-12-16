# CampusOne AI Frontend Architecture

## Purpose and boundaries

CampusOne AI is a responsive, multilingual campus operations frontend for students, faculty, department staff and administrators. Its primary journey is report an issue → backend analysis → assignment → status tracking → resolution. This project is a client for the existing FastAPI API at `VITE_API_BASE_URL`; it does not create a production backend, database, authentication authority, Gemini integration, or campus-specific factual data. The frontend root is `frontend/`; the backend remains in the sibling `backend/` directory.

Production mode is API-only. `VITE_ENABLE_MOCKS=false` is the default, and mock use is explicit, visibly labeled, and never activated after an API error. Current backend capabilities were checked against `backend/app/main.py`, `backend/app/schemas/__init__.py`, `backend/app/models/__init__.py`, and `integration/BACKEND_HANDOVER.md` on 2026-12-16. Implemented endpoints include health/readiness; register/login/refresh/logout/me; complaint create/list/detail/history/status/assign; department list; and a minimal admin overview. Several proposed endpoints in the competition brief do not currently exist; integration documentation records those blockers.

## Visual system

**Direction:** Quiet campus operations desk with an editorial productivity-SaaS sensibility. The user-provided blue/indigo/teal direction is retained rather than introducing alternate visual concepts.

- **Principles:** action-first information hierarchy; calm, legible status communication; consistent role-aware navigation; progressive disclosure for dense workflows.
- **Color:** deep ink-blue anchors, clean white/soft slate surfaces, blue for primary actions, teal for AI/assistive cues, and semantic green/amber/red used with text labels and icons. Tokens are centralized in `src/styles/tokens.css`.
- **Layout:** public pages use generous editorial sections; authenticated pages use a compact, collapsible operations sidebar and a clear working canvas. Mobile collapses navigation and prioritizes dashboard, report, complaints, assistant and more.
- **Signature elements:** the original CampusOne mark combines a campus arch and connected nodes; status timelines use a slim continuous rail; AI recommendations use a small teal-labeled insight panel.
- **Interaction:** forms remain keyboard-first, announce validation, prevent duplicate submission and show explicit loading, error and success states. Motion is restrained and disabled by reduced-motion/low-bandwidth settings.
- **Typography:** system UI sans stack for fast loading, with Noto Sans Devanagari and Noto Sans Gujarati/system script fallbacks. No remotely loaded font dependency.
- **Brand:** one campus operations platform for people who need to resolve everyday campus tasks; clear, helpful, accountable.
- **Voice:** practical, calm and non-promissory. Example: “Tell us what needs attention.” “AI suggestions help route the report; the campus team confirms the next step.”

## Technology and structure

React + strict TypeScript + Vite; React Router for routes and lazy boundaries; TanStack Query for server state; Fetch API in `src/services/api.ts`; React Hook Form + Zod for validation; i18next/react-i18next for English, Hindi and Gujarati; Lucide React for icons; Recharts only for backend-provided admin aggregates; Tailwind is available for lightweight utility styling while the original component system and CSS tokens own visual design. Markdown responses are sanitized before display. No separate UI foundation is installed.

Feature code is grouped under `src/components`, `src/pages`, `src/services`, `src/locales`, `src/hooks`, `src/context`, `src/types`, `src/schemas`, and `src/styles`. Public and protected route shells are separate. Page modules are lazy-loaded. API payload and enum types remain snake_case/exact backend values at the boundary; UI translations are separate.

## Authentication and data

The current API returns access and refresh tokens in JSON. The access token stays in memory; the refresh token is kept only in `sessionStorage` for tab-scoped session restoration because the current API does not set an HttpOnly cookie. This is a documented interim trade-off and XSS exposure; never put either token in `localStorage`, logs, analytics or URLs. The backend should migrate refresh tokens to secure HttpOnly `SameSite` cookies and enable the corresponding CSRF protections; until then, sessions end when the tab session is cleared. The backend remains authoritative for authorization. UI route guards and role-aware navigation are not security controls.

Complaint submission follows the actual schema (`title`, `description`, `location`), sends `Idempotency-Key`, and consumes the backend-provided `analysis`; the current endpoint does not accept attachments/category or expose AI-pending state. Complaint history and status transitions use backend responses. Filters can only be applied to the records fetched because current list API accepts pagination but no filters/search. No status change is shown as complete until confirmed by the API.

## Accessibility, performance and low bandwidth

Use semantic landmarks and headings, visible focus rings, labeled inputs, keyboard-operable menus, status text/icons in addition to color, descriptive icon labels, touch targets of at least 44 CSS px where practical, `prefers-reduced-motion`, scalable type, light/dark/high-contrast modes, and a useful low-bandwidth mode. Low-bandwidth mode disables nonessential motion/media/map loading and background refresh. Public app shell uses text/SVG assets and avoids remote images. Server state is cached/deduplicated by TanStack Query; route chunks are lazy-loaded.

## SEO and runtime

Public routes carry route-specific title/description metadata and the initial HTML carries a useful homepage description; no canonical URL is invented. `public/manus-routes.json` lists application pages. `robots.txt` blocks private dashboard paths. Because Vite is a client-rendered SPA, search crawlers requiring content without JavaScript and true route-specific HTTP 404 behavior need future static prerender/SSR or deployment routing; this remains an SEO integration limitation, not a claimed capability.

## Verified source and integration blockers

Known current API requests and payloads are recorded in `integration/FRONTEND_BACKEND_CONTRACT.md`. Missing backend modules include lost/found, chat, timetable, resources, campus locations, emergency contacts, notifications, comments, feedback, password change/profile edit, staff membership/permissions, and detailed analytics. These screens must show an explicit backend-unavailable or demo state until corresponding API contracts are supplied. The only available server is the user's FastAPI service; no Manus server/database capability is provisioned for this project.