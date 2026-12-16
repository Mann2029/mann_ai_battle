# CampusOne AI — Security Audit Report

- **Password Hashing & Auth:** Argon2id password hashing; JWT access tokens (15-minute expiry) + refresh token rotation; logout revokes refresh tokens; password/role/deactivation invalidates active sessions.
- **Refresh Token Storage Evaluation:** Currently stored in tab-scoped `sessionStorage` per `FRONTEND_BACKEND_CONTRACT.md` (backend returns refresh token in JSON). Migrating to `HttpOnly; SameSite=Lax` cookies is recommended for production deployment alongside CSRF double-submit/origin checks, but preserved as-is to maintain strict backend contract compatibility.
- **API & Input Security:** Pydantic strict schemas on backend, Zod validation on frontend, SQLAlchemy ORM parameterized queries (SQL injection protected), `rehype-sanitize` on Markdown AI responses (XSS protected), MIME/size validation on uploads, hashed QR location tokens, and per-IP/group rate limiting.
- **Secrets Hygiene:** `.env` and `.runtime/` are gitignored; no API keys, DB passwords, or JWT secrets are committed or exposed in frontend bundles.
- **Automated Security Tests:** Covered by `backend/tests/test_security.py` (included in `22 passed` `pytest -q` run).
