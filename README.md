# CampusOne AI

**Report Smarter. Resolve Faster. Build a Better Campus.**

![React](https://img.shields.io/badge/React-18-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6) ![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688) ![MySQL](https://img.shields.io/badge/MySQL-8-4479A1) ![AI](https://img.shields.io/badge/AI-Gemini-4285F4)

## Overview

CampusOne AI is an AI-powered smart campus web application focused on infrastructure management, maintenance intelligence and accountability. It enables students and faculty to report campus problems, helps maintenance teams prioritize and resolve complaints, and gives administrators insight into recurring infrastructure failures.

Built for the Smart Campus Applications theme of AI Battle, the platform combines QR-based reporting, Gemini AI, automated deadline escalation, repair verification and historical maintenance analysis in a premium light-themed interface.

## Problem Statement

Traditional campus complaint processes can suffer from fragmented reporting, unclear responsibilities, delayed repairs, duplicate complaints and limited accountability. CampusOne AI provides a centralized workflow from initial reporting to verified resolution and preventive maintenance recommendations.

## Key Features

| Module | Capabilities |
|---|---|
| Smart complaint management | Photo uploads, AI classification, priority recommendations, department suggestions, duplicate detection, tracking, comments and history |
| QR Smart Reporting | Camera and image scanning, verified location lookup, manual fallback, administrator QR generation, PNG download, printing and revocation |
| SLA escalation | Configurable deadlines, overdue detection, automatic escalation, notifications and audited deadline extensions |
| Repair accountability | Repair photographs, before-and-after comparison, student confirmation, rejection, reopening and feedback |
| Maintenance intelligence | Historical recurrence detection, distinct incident analysis and preventive maintenance recommendations |
| AI Lost and Found | Lost/found reports, image and description matching, ownership claims and notifications |
| AI campus assistant | Campus-related assistance, multilingual responses and chat history |
| Academic services | Timetables, faculty resource sharing and student downloads |
| Campus services | Location directory, verified emergency contacts and notifications |
| Administration | User and department management, location management, analytics, audit logs and maintenance recommendations |
| Accessibility | English, Hindi and Gujarati, adjustable font size, dark mode, high contrast, reduced motion and low-bandwidth mode |
| User experience | Liquid Glass Light Edition, interactive 3D campus, animated bento grid, responsive dashboards and static 3D fallback |

## User Roles

| Role | Responsibilities |
|---|---|
| Student | Report and track complaints, verify repairs, access campus services |
| Faculty | Report classroom issues, view timetables and share academic resources |
| Department staff | Manage assigned complaints, update progress and submit repair evidence |
| Administrator | Manage users, departments, QR codes, SLA policies, escalations and analytics |

## Complaint Workflow

```mermaid
flowchart TD
    A[Scan QR or select location] --> B[Submit description and photograph]
    B --> C[Gemini AI analysis]
    C --> D[Department assignment and SLA deadline]
    D --> E[Maintenance in progress]
    E --> F[Upload repair evidence]
    E --> G[Automatic escalation if overdue]
    G --> E
    F --> H{Student verifies repair}
    H -->|Confirmed| I[Resolved]
    H -->|Rejected| E
    I --> J[Historical recurrence analysis]
    J --> K[Preventive maintenance recommendations]
```

AI provides recommendations; authorization, deadlines and status transitions are enforced by backend business logic. Historical recurrence analysis is not a validated predictive maintenance model.

## System Architecture

```mermaid
flowchart LR
    U[Students / Faculty / Staff / Admin] --> F[React frontend]
    F -->|REST API| B[FastAPI backend]
    B --> D[(MySQL)]
    B --> A[Gemini API]
    B --> S[Authorized file storage]
    J[Background scheduler] --> B
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| 3D and animation | Three.js, React Three Fiber, Drei, Motion |
| Charts and data fetching | Recharts, TanStack Query |
| QR | qrcode, jsqr |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | MySQL 8, Alembic migrations |
| AI | Google Gemini API; reported tested model: gemini-3.5-flash-lite |
| Authentication | JWT, Argon2id, role-based access control |
| Testing | Pytest, Vitest, TypeScript checks |

## Project Structure

Key directories and files reported in the project audit (not an exhaustive tree):

```text
CampusOne-AI/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   └── pages/
│   ├── tests/
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── jobs/
│   │       ├── scheduler.py
│   │       ├── escalation_job.py
│   │       └── recurrence_analysis_job.py
│   ├── scripts/
│   └── tests/
├── integration/
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm compatible with the frontend lockfile
- Python 3.11 (or the version specified by the backend)
- MySQL 8 running locally
- Gemini API key for live AI functionality
- Git

Clone your repository using its actual GitHub URL, or open the existing local project directory.

### 1. Configure MySQL

Create a development database if it does not already exist:

```sql
CREATE DATABASE IF NOT EXISTS campusone_ai
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Use a dedicated database account with the necessary permissions. Do not reset an existing database.

### 2. Start the backend (Windows PowerShell)

From the project root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

If the virtual environment already exists, reuse it. Use the repository's actual dependency file if its name differs.

Create a local `.env` from `.env.example` if available. Do not overwrite an existing working configuration. Configure MySQL credentials, JWT secrets and Gemini credentials using the actual backend configuration schema.

Typical configuration keys (verify against the repository):

```dotenv
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=campusone_ai
MYSQL_USER=campusone_app
MYSQL_PASSWORD=
JWT_SECRET_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
ENABLE_BACKGROUND_SCHEDULER=true
ESCALATION_JOB_INTERVAL_SECONDS=300
RECURRENCE_JOB_INTERVAL_SECONDS=900
```

Supply your own secrets locally. Never commit `.env` files.

```powershell
alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Use the project's documented seed/setup scripts if demonstration accounts or reference records are needed.

### 3. Start the frontend

Open a second terminal at the project root:

```powershell
cd frontend
npm ci
npm run dev
```

Use `npm install` if no npm lockfile exists. The reported development configuration uses:

```dotenv
VITE_API_BASE_URL=/api/v1
VITE_ENABLE_MOCKS=false
```

Vite proxies `/api` to the local FastAPI server. Production hosting requires its own API routing or reverse proxy configuration.

### Local URLs

| Service | URL |
|---|---|
| Frontend | http://127.0.0.1:5173/ |
| Backend | http://127.0.0.1:8000/ |
| Swagger API documentation | http://127.0.0.1:8000/docs |
| OpenAPI specification | http://127.0.0.1:8000/openapi.json |
| Health check | http://127.0.0.1:8000/api/v1/health |
| Readiness check | http://127.0.0.1:8000/api/v1/health/ready |

## Automatic Background Jobs

The reported FastAPI lifespan scheduler runs escalation processing every 300 seconds and recurrence analysis every 900 seconds by default. Intervals are configurable. The backend must remain running for these jobs to execute.

Manual diagnostic commands (from `backend/`):

```powershell
python -m app.jobs.escalation_job
python -m app.jobs.recurrence_analysis_job
```

Demonstration SLA policies: Critical — 2 hours; High — 8 hours; Medium — 24 hours; Low — 72 hours. These are proposed configurable demo values, not verified institutional policies.

## Testing

Backend (from `backend/`, with the virtual environment active):

```powershell
python -m pytest -q
python -m scripts.smoke_test
python -m scripts.live_ai_smoke
```

Use an isolated test database for automated tests. The live AI smoke test requires valid Gemini credentials and network access.

Frontend (from `frontend/`):

```powershell
npm run typecheck
npm run test
npm run build
```

### Latest Reported Results

| Check | Result |
|---|---|
| Backend tests | 22 passed, 1 warning |
| Frontend tests | 3 passed |
| TypeScript | 0 errors |
| Production frontend build | Passed |
| Live Gemini classification | Passed: Water and plumbing |
| Backend health and readiness | HTTP 200 |
| Vite API proxy | HTTP 200 |
| Browser Playwright E2E | Pending |
| Lighthouse measurements | Pending |
| Scheduler processing eligible records automatically | Further runtime verification needed |

Results are from the latest development audit, not an independent verification of every feature.

## Security and Privacy

The project reports Argon2id password hashing, JWT authentication, role-based authorization, parameterized database queries, rate limiting, input validation, sanitized Markdown and hashed QR references. Refresh tokens currently use sessionStorage according to the audit; secure HttpOnly refresh cookies and associated CSRF controls require further review. Never expose database credentials, AI keys or JWT secrets in frontend code or Git history. Use HTTPS in production and restrict access to uploaded evidence and personal information.

## AI Battle Requirements

| Requirement | Current reported status |
|---|---|
| Multilingual support | Implemented |
| Accessibility | Implemented; manual verification pending |
| Authentication | Implemented and backend tested |
| Database integration | MySQL connected and tested |
| Multipage structure | Implemented |
| Responsive design | Browser verification pending |
| Real-world problem solution | Core workflow implemented; browser E2E pending |
| Performance optimization | Code splitting implemented; Lighthouse pending |
| External API integration | Live Gemini classification verified |
| GitHub connectivity | Remote configuration and push pending at time of audit |

## Development Status

The project is reported ready for a local demonstration, subject to final acceptance testing. Remaining work includes browser E2E testing, supporting feature walkthroughs, scheduler verification with eligible records, production API routing verification, security review, Lighthouse measurements and GitHub connectivity. Competition eligibility, including use of previously developed code, must be confirmed with organizers.

## Audit Documentation

See the `integration/` directory for the reported project audit, feature completion matrix, background job verification, security audit, end-to-end test report, performance audit and final competition readiness report.

## Author

**Mann Chavda** — CampusOne AI

GitHub: [Mann2029](https://github.com/Mann2029)


