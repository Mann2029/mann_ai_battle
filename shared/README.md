# Frontend contract
Base URL: http://127.0.0.1:8000/api/v1. Generated paths and input schemas: shared/contracts/openapi.yaml. Fields use snake_case.

Use Authorization: Bearer access_token. Login uses identity/password; registration username/email/password; refresh/logout refresh_token JSON. No authentication cookies.

Success envelope: success/message/data/request_id. Errors: success=false/message/error.code/error.details/request_id. Paginated lists add page/page_size/total/total_pages, default 20/max 100.

POST /complaints requires Idempotency-Key (8-80 characters), title/description/location JSON. Reuse keys only for identical payloads. AI failure retains reports with source=fallback/manual_review=true. Admin assigns departments; assigned staff progresses issues; reporter closes/reopens resolved issues. See shared/constants/complaint_status.json.

Upload via /complaints/{cid}/attachments, /lost-found/{iid}/attachments or /resources/{rid}/attachments. Multipart field file. Download /attachments/{aid} with bearer authentication. JPEG/PNG/WebP; restricted PDFs for resources. Max 5 MiB. Images re-encoded. POST /complaints/{cid}/analyze-image analyzes uploaded images.

Lost/found listings omit private_details. Claimant/admin alone access claim evidence. Administrative approval is mandatory before return. Match scores rank similarity, not ownership probability.

Create /chat/sessions then POST /chat/sessions/{sid}/messages with text/language. en/hi/gu supported; conversations are private. Accept-Language supports en/hi/gu. Machine enums remain untranslated.

Timetable day Monday=0 through Sunday=6; lecture times Asia/Kolkata, other timestamps UTC. Students see profile semester, faculty sees assigned lectures.

Render text safely, never raw HTML. Configure the frontend origin in CORS. Frontend never connects to MySQL. Emergency contacts are verified entries only; no responder dispatch.


Incremental upgrade (migration 0003, no record deletion): QR location tokens are random, stored hashed, and only identify verified locations. QR payload is the opaque token returned by POST /campus/locations/{id}/qr; resolve with GET /campus/locations/qr/{token}. The token is shown only when created or regenerated. Complaints may include location_id plus matching verified location name; older location-only requests remain accepted.
SLA defaults (demonstration only): CRITICAL 120, HIGH 480, MEDIUM 1440, LOW 4320 minutes. Policies are versioned; extensions preserve original_deadline_at. Reopened complaints get a new deadline and history entry. Run python -m app.jobs.escalation_job every 5 minutes through an OS scheduler, independent of frontend. Row locking and unique complaint/level escalation prevent duplicate records. First level alerts department staff; second alerts admins. Emergency contact directory remains separate; escalation is not dispatch.
Repair upload: POST /complaints/{id}/repair-evidence multipart file, description and resolution_notes. Images only. Staff submits AWAITING_VERIFICATION; reporter uses POST /complaints/{id}/verification with action CONFIRM or REJECT and mandatory reason. Admin overrides require reasons; old RESOLVED records remain compatible. Original and repair attachment purpose is returned by attachment listing.
Recurrence: run python -m app.jobs.recurrence_analysis_job on a schedule. Demonstration defaults: 3 distinct reports in 30 days, 5 in 90 days or 2 reopenings. Rejected and flagged duplicates are excluded. Without equipment_identifier the result is a location/category pattern. Gemini suggestions use validated JSON; deterministic recommendation names source complaint IDs when AI is unavailable. Admin analytics endpoints support pagination/date/location/department filters. Thresholds are environment settings RECURRENCE_RECENT_DAYS, RECURRENCE_RECENT_COUNT, RECURRENCE_WINDOW_DAYS, RECURRENCE_WINDOW_COUNT and RECURRENCE_REOPEN_COUNT.
Verification: 22 tests passed on isolated MySQL 8.0.46, migration 0003 applied to application and test databases, Ruff clean, 69 OpenAPI paths and 30 tables exported. Local Python 3.12; Docker target Python 3.11. New Gemini recurrence output not tested live. One upstream Starlette/httpx deprecation warning. Existing frontend must update for AWAITING_VERIFICATION; no automated frontend changes.
