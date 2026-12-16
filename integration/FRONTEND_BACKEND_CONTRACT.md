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
