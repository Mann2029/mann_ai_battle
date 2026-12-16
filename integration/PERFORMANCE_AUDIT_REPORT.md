# CampusOne AI — Performance Audit Report (Measured)

## Production Lighthouse Audit (`vite preview` at `http://127.0.0.1:4173/`)
- **Performance:** `44 / 100`
- **Accessibility:** `96 / 100`
- **Best Practices:** `100 / 100`
- **SEO:** `100 / 100`
- **LCP (Lab):** `6.7 s`
- **CLS (Lab):** `0`
- **Total Blocking Time (Lab):** `3,670 ms` *(Laboratory TBT, not real-user INP)*

## Bundle & Bottleneck Analysis
- `dist/assets/index-*.css`: `64.34 kB` (gzip `12.98 kB`)
- `dist/assets/HomePage-*.js`: `124.79 kB` (gzip `45.21 kB`)
- `dist/assets/Campus3DHero-*.js`: `917.29 kB` (gzip `245.96 kB`) — lazy-loaded via `React.lazy`, containing `three` + `@react-three/fiber` + `@react-three/drei`. Under Lighthouse's 4x CPU mobile throttling, WebGL initialization and parsing of this chunk drive the 6.7s LCP and 3.67s TBT.
- **Mitigation Already Active:** Enabling **Low-Bandwidth Mode** or **Reduced Motion** (or when WebGL is unavailable) skips loading `Campus3DHero` and renders `Campus3DFallback.tsx` (inline SVG).
