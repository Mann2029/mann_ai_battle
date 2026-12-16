# Mock to real API guide

`VITE_ENABLE_MOCKS=true` enables the existing local demo adapter only in non-production builds. It is not a persistence layer and must not be treated as campus data.

When Codex endpoints are available:

1. Keep `VITE_ENABLE_MOCKS=false`.
2. Confirm `VITE_API_BASE_URL` points at the authorized FastAPI API.
3. Implement typed service modules using `apiRequest` / `apiRequestPage`.
4. Replace contract-preview UI states with query and mutation responses.
5. Preserve loading, empty, error and retry states.
6. Do not silently fall back to mocks after live API errors.
