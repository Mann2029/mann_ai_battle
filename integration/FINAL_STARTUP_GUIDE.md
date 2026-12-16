# CampusOne AI — Final Startup Guide

1. **Start MySQL & Backend (from `backend/`):**
   ```powershell
   .venv\Scripts\python.exe -m scripts.start_mysql
   .venv\Scripts\python.exe -m alembic upgrade head
   .venv\Scripts\python.exe -m scripts.seed_database
   .venv\Scripts\python.exe -m scripts.seed_demo_data
   .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
   ```
2. **Start Frontend (from `frontend/`):**
   ```powershell
   npm install
   npm run dev
   ```
3. **Open App:** `http://127.0.0.1:5173/` (API Docs: `http://127.0.0.1:8000/docs`).
4. **Demo Credentials:** Stored locally in `backend/.runtime/demo_accounts.json` for `demo_admin`, `demo_student`, `demo_faculty`, and `demo_staff`.
5. **Production Deployment Note:** In production (without Vite's `/api` proxy), set `VITE_API_BASE_URL` to your HTTPS FastAPI URL and add the production frontend origin to `CORS_ORIGINS` in `backend/.env`.
