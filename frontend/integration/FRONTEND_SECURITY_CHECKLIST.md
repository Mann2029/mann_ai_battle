# Frontend security checklist

- No backend, database or server-side auth was created.
- No API keys or database credentials are present in frontend configuration.
- Browser calls use the centralized API client and backend-provided auth contract.
- Production mocks remain disabled by default.
- File pickers validate image MIME type and a 5 MB client-side limit before upload.
- QR payloads are treated as untrusted references until backend verification.
- Complaint status transitions are never confirmed locally; the API response is authoritative.
- Markdown rendering uses `rehype-sanitize`.
- Protected routes improve UX but do not replace backend authorization.
