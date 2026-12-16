# CampusOne AI — Project Architecture Explanation

- **Frontend (`frontend/`):** React 18 + TypeScript + Vite + Tailwind CSS + React Three Fiber (`@react-three/fiber` v8) + `motion` + `i18next` (`en`, `hi`, `gu`) + `recharts` + `qrcode` + `jsqr`.
  - Uses centralized design tokens (`src/styles/tokens.css`, `src/styles/app.css`) with Light Mode default, optional Dark & High Contrast modes, and automatic WebGL/low-bandwidth SVG fallback (`Campus3DFallback.tsx`).
  - Communicates exclusively with FastAPI via `src/services/api.ts` (proxied via Vite `/api` in dev).
- **Backend (`backend/`):** Python 3.12 + FastAPI 1.1.0 + SQLAlchemy + Alembic (`0003`) + Argon2id + JWT + Gemini (`gemini-3.5-flash-lite`).
  - Background scheduler (`app/jobs/scheduler.py`) runs `process_escalations` and `recurrence.detect` periodically inside FastAPI lifespan with atomic transactions and row-level locking.
- **Database:** MySQL 8.0.46 (`127.0.0.1:3308`) with 30 tables, foreign keys, idempotency constraints, and hashed QR tokens.
