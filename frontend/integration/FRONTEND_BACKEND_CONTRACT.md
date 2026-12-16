# Frontend-backend contract notes

The browser communicates only with the configured `VITE_API_BASE_URL` through `src/services/api.ts`. Never place MySQL credentials, Gemini keys or signing secrets in Vite environment variables.

## New module contracts

- QR reporting: `GET /campus/locations/qr/{token}`, `POST /campus/locations/{id}/qr`, `PATCH /campus/locations/{id}/qr`.
- Escalation: `GET /complaints/{id}/escalations`, `GET /admin/sla-policies`, `PATCH /admin/sla-policies/{id}`, `GET /admin/escalations`, `POST /complaints/{id}/deadline-extension`.
- Evidence and verification: `POST /complaints/{id}/repair-evidence`, `POST /complaints/{id}/verification`.
- Recurrence intelligence: `GET /analytics/recurring-issues`, `GET /analytics/recurring-issues/{id}`, `GET /analytics/maintenance-recommendations`.

The actual FastAPI OpenAPI document is authoritative for payloads, authentication, pagination, file upload behavior and error codes. The new UI deliberately labels unavailable data as backend-dependent and does not fabricate successful submissions or production statistics.

## Required statuses

`SUBMITTED`, `UNDER_REVIEW`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_VERIFICATION`, `RESOLVED`, `CLOSED`, `REOPENED`, `REJECTED`.
