# CampusOne AI — Frontend

A mobile-first React + TypeScript application for campus issue reporting and student services. This folder is an isolated frontend client for the existing FastAPI backend in `../backend`; it does not contain a second production backend or database.

## Run locally

1. Install Node.js compatible with Vite 6 and npm 11. The project pins `npm@11.17.0`.
2. From this directory, run `npm install`.
3. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`). Keep `VITE_ENABLE_MOCKS=false` for production/API integration.
4. Start with `npm run dev` (Windows PowerShell users can run `npm.cmd run dev`). Vite binds only to loopback at port 5173.
5. Build with `npm run build`; run strict types with `npm run typecheck` and tests with `npm test`.

The backend must allow the frontend origin in its CORS configuration. Its current sample allows `http://localhost:5173`; if the browser visits through `127.0.0.1`, include that exact origin too. Backend setup, database migrations and secrets remain managed in `../backend`; never put database/JWT/Gemini secrets in this frontend.

## Runtime behavior

- API calls are centralized in `src/services/` and use the real FastAPI paths/payloads verified in `integration/FRONTEND_BACKEND_CONTRACT.md`.
- API failures are shown as errors. They never activate mock responses.
- `VITE_ENABLE_MOCKS=true` explicitly opts into clearly labeled frontend demo fixtures for supported demonstration flows; it is not a database or proof of backend integration.
- Access tokens stay in memory. Because the current backend sends refresh tokens in JSON rather than secure cookies, a refresh token is retained in `sessionStorage` for the current tab session only. This is an interim risk; see `integration/AUTHENTICATION_FLOW.md`.
- Authenticated route checks only improve navigation; FastAPI authorization remains authoritative.
- Several secondary routes are present as honest backend-dependent states until Codex publishes their contracts/endpoints. No campus institution, statistics or emergency number is invented.

## Design and accessibility

The original CampusOne mark, blue/indigo/teal design tokens, English/Hindi/Gujarati message catalogs, reduced-motion support, theme/high-contrast settings, adjustable type and low-bandwidth controls are kept locally. No external font or decorative media download is required.

## Project structure

See `architecture.md`, `requirements.md` and the root-level `../integration/FRONTEND_*.md` handover documents. The Vite SPA uses route-level code splitting and `public/manus-routes.json`. It does not yet prerender every public route for JavaScript-free crawlers; configure a real deployment origin before adding canonical URLs or absolute sitemap entries.
