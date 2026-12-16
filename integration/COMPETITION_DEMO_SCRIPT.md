# CampusOne AI — Competition Demo Script (3–5 Minutes)

1. **Homepage & 3D Smart Campus (45s):**
   - Open `http://127.0.0.1:5173/`. Highlight the **CampusOne Intelligence — Light Edition** Liquid Glass UI, interactive 3D campus (click Science Labs / Academic Block), 12-card Bento Grid, and 9-step Complaint Lifecycle.
   - Toggle language (`English` → `हिन्दी` → `ગુજરાતી`) and Accessibility (`Text size`, `Low-bandwidth` showing automatic SVG 3D fallback).
2. **QR Smart Reporting & AI Complaint Analysis (60s):**
   - Sign in as `demo_student` (password in `backend/.runtime/demo_accounts.json`).
   - Open **Report an issue** (`/app/complaints/new`), click **Scan Location QR** → select or scan `Lab 204`.
   - Submit a broken projector/AC issue with photo → show **AI Advisory** (category, priority, suggested department, duplicate check).
3. **Maintenance Staff & Repair Evidence (45s):**
   - Sign in as `demo_staff` → `/staff` queue → open complaint → upload repair evidence photo + notes → mark `AWAITING_VERIFICATION`.
4. **Student Verification & Reopening (30s):**
   - Sign back in as `demo_student` → **Confirm Resolution** (`RESOLVED`) or demonstrate **Reject & Reopen** with mandatory reason.
5. **Admin Command Center & Maintenance Intelligence (45s):**
   - Sign in as `demo_admin` → `/admin` (KPIs & Recharts analytics) → `/admin/intelligence`:
     - **QR Management:** Generate QR, preview, Download PNG / Print Label.
     - **SLA & Escalations:** Show versioned SLA policies & automatic escalation log.
     - **Recurring Intelligence:** Show `Lab 204` `AC-LAB204-01` recurring cluster & preventive maintenance recommendation.
