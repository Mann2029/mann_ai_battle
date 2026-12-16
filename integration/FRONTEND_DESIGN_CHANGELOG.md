# CampusOne AI — Frontend Design & Integration Changelog

## Theme & Design System (CampusOne Intelligence — Light Edition)
- Replaced dark hero (`#121d36`), dark sidebar (`#18243e`), and dark footer with a **light-first** design system (`#FFFFFF`, `#F8FAFC`, `#EFF6FF`, `#F5F3FF`, `#ECFDF5`, `#2563EB`, `#7C3AED`, `#0F172A`).
- Centralized design tokens in `frontend/src/styles/tokens.css` and `frontend/tailwind.config.ts`, preserving optional Dark Mode and High Contrast Mode.
- Loaded `Inter`, `Noto Sans Devanagari`, and `Noto Sans Gujarati` in `frontend/index.html` for English, Hindi, and Gujarati rendering.

## Homepage & 3D Experience
- Added lazy-loaded interactive 3D Smart Campus hero (`src/components/campus3d/Campus3DHero.tsx`) using `@react-three/fiber` v8 + `@react-three/drei` v9 + `three`.
- Added automatic SVG architectural fallback (`src/components/campus3d/Campus3DFallback.tsx`) when WebGL is unavailable, `reducedMotion` is enabled, or `lowBandwidth` is enabled.
- Added 12-card interactive Bento Grid (`src/components/home/BentoGridShowcase.tsx`) and 9-step Complaint Lifecycle Showcase (`src/components/home/ComplaintLifecycleShowcase.tsx`).
- Upgraded `PublicLayout` to a floating translucent white glass navbar and light footer.

## Backend Integration & Competitive Feature Modules
- Added `frontend/.env` pointing to `http://localhost:8000/api/v1` with `VITE_ENABLE_MOCKS=false`.
- Extended `src/types/api.ts` and created `src/services/upgradeService.ts` for all FastAPI migration-0003 endpoints:
  - QR location resolution & admin token management (`/campus/locations/qr/{token}`, `/campus/locations/{lid}/qr`).
  - Versioned SLA policies & escalation logs (`/admin/sla-policies`, `/admin/escalations`, `/complaints/{cid}/escalations`, `/complaints/{cid}/deadline-extension`, `/complaints/{cid}/deadline-history`).
  - Repair evidence upload & student/admin verification (`/complaints/{cid}/repair-evidence`, `/complaints/{cid}/verification`, `/complaints/{cid}/verifications`, `/admin/verifications/pending`).
  - Recurring issue analytics & preventive recommendations (`/analytics/recurring-issues`, `/analytics/maintenance-recommendations`).
- Created `src/components/complaints/QrLocationResolver.tsx` (camera via `jsqr` with immediate stream cleanup, QR image upload, and manual verified location fallback).
- Updated `src/pages/student/ComplaintPages.tsx` (`NewComplaintPage` + `ComplaintDetailPage`) and `src/components/MaintenanceIntelligence.tsx` (`/admin/intelligence`) to use live FastAPI endpoints.
