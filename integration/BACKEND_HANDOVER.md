# CampusOne AI backend
Run from backend: .venv/Scripts/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
Docs: http://127.0.0.1:8000/docs. Base API: /api/v1.
MySQL 8.0.46: 127.0.0.1:3308; persistent data .runtime/mysql. Credentials: ignored .env/.env.test. Demo passwords: .runtime/demo_accounts.json.
Fresh setup: install requirements-dev.txt, configure .env, alembic upgrade head, python -m scripts.seed_database.
Implemented: auth/profile/password/deactivation/roles, department memberships, full complaint lifecycle/assignments/classification/comments/feedback/images, lost-found matching/claims/verification/return, multilingual grounded chat, timetable, resources/uploads, verified campus/emergency directory, notifications, analytics and audit logs.
Validation: pytest -q; ruff check app tests scripts alembic; python -m scripts.verify_environment; python -m scripts.live_ai_smoke; python -m scripts.export_contracts.
18 tests passed using real MySQL. Live Gemini classification passed with gemini-3.5-flash-lite. Tests mock AI and use only campusone_ai_test; test timetable rows are cleared. Python 3.12 locally; Python 3.11 Docker runtime.
Deploy with HTTPS, explicit CORS, persistent volumes, backups and secrets. Use one worker for in-memory limits. Docker configuration supplied but execution unverified. Use a separate migration principal in production.
Boundaries: campus facts must be supplied by administrators; no emergency dispatch. AI is advisory, prompt injection cannot be guaranteed eliminated. PDFs lack antivirus/CDR. Refresh is JSON bearer, not cookies: store in memory or secure BFF. Logout revokes refresh; access expires after 15 minutes; password/role/deactivation invalidate access immediately. Exhaustive endpoint-specific response models remain a contract improvement. Directories/history have fixed caps. Frontend accessibility/responsiveness and Docker require separate testing. GitHub remote is not configured.
22 tables, single role per user, enum categories and consolidated attachments. Frozen Alembic migrations are authoritative; schema.sql is generated.
