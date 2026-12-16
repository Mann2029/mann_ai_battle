# CampusOne AI — Background Job Verification

- **Scheduler Implementation:** Added `backend/app/jobs/scheduler.py` and wired `background_scheduler_lifespan` into `backend/app/main.py`.
- **Jobs Managed:**
  - `app.services.upgrade.process_escalations` (interval configurable via `ESCALATION_JOB_INTERVAL_SECONDS`, default `300`s).
  - `app.services.recurrence.detect` (interval configurable via `RECURRENCE_JOB_INTERVAL_SECONDS`, default `900`s).
- **Safeguards:**
  - Runs automatically inside FastAPI lifespan without manual commands or an open browser (`ENABLE_BACKGROUND_SCHEDULER=true`).
  - Uses `with Session.begin() as session:` for atomic transactions and existing row-level locks / unique constraints to prevent duplicate escalations.
  - Logs exceptions without crashing the worker loop.
- **Manual CLI Verification:**
  - `python -m app.jobs.escalation_job` → `Processed 0 overdue complaints` (exit 0)
  - `python -m app.jobs.recurrence_analysis_job` → `Detected 0 recurring groups` (exit 0)
