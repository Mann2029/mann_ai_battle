# CampusOne AI — Performance Audit Report

- **Production Bundle (`vite build`):**
  - `dist/index.html`: `1.81 kB` (gzip `0.73 kB`)
  - `dist/assets/index-*.css`: `64.29 kB` (gzip `12.97 kB`)
  - `dist/assets/HomePage-*.js`: `124.79 kB` (gzip `45.22 kB`)
  - `dist/assets/Campus3DHero-*.js`: `917.29 kB` (gzip `245.96 kB`) — **lazy-loaded** only when WebGL is supported and neither `reducedMotion` nor `lowBandwidth` is enabled.
- **Optimizations Applied:** Route-based `React.lazy` splitting across all pages, lazy-loaded 3D Three.js chunk, SVG fallback for low-bandwidth/reduced-motion/no-WebGL, and TanStack Query caching (`refetchOnWindowFocus: !lowBandwidth`).
- **Lighthouse / Core Web Vitals:** Not run in Chrome DevTools / Lighthouse CLI in this session; LCP/INP/CLS scores are not fabricated.
