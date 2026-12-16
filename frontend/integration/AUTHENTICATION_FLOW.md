# Authentication flow

The frontend presents login and registration forms, restores a session through the existing auth service, applies protected route UX and exposes logout. Access tokens and refresh behavior follow the Codex API contract through `src/services/authService.ts`.

The frontend does not hash passwords, sign tokens, decide authorization or claim that a mock login is production authentication. Backend 401/403 responses remain authoritative and should route users to re-authentication or an access-denied state.
