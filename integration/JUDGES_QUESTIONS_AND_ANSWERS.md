# CampusOne AI — Judges Q&A

**Q1: What happens if Gemini AI is unavailable or returns an unexpected response?**
A: Complaint submission never fails. FastAPI validates AI JSON strictly and falls back to `source="fallback"` with `manual_review=true`, while deterministic rules handle recurrence recommendations if AI is unavailable.

**Q2: How do you prevent duplicate complaints or duplicate escalations?**
A: `POST /complaints` enforces a unique `(user_id, idempotency_key)` constraint. Automatic escalations use database row locking (`WITH FOR UPDATE`) and unique `(complaint_id, escalation_level)` constraints.

**Q3: Can a student or staff member forge a QR code or fake a repair?**
A: QR tokens are random, stored SHA-256 hashed in `location_qr_codes`, and validated server-side. Staff cannot close a complaint directly—uploading repair evidence moves it to `AWAITING_VERIFICATION`, requiring student confirmation or an audited Admin override.

**Q4: How does the app handle low-bandwidth or older devices?**
A: Enabling Low-Bandwidth Mode (or Reduced Motion, or missing WebGL) automatically disables the 917 kB lazy-loaded 3D Three.js chunk and renders a lightweight static SVG campus diagram, while disabling background focus refetches.
