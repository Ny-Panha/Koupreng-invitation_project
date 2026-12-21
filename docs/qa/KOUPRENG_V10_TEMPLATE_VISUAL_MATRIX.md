# KOUPRENG V10 — Multi-Viewport Responsive & Visual Evidence Matrix

## 1. Real-Browser Template & Responsive Matrix (`v10-acceptance.spec.js`)

Executed in headless Chromium against the built production `frontend-user` bundle (`vite preview` on `127.0.0.1:4173`).

### 1.1 Active Wedding Templates Preview (`390×844` Mobile Viewport)

| Template Code | Mandatory Closing Rendered | Demo Couple (`សុខ ដារ៉ា` & `កែវ ធីតា`) | Programme / Menu Present | Horizontal Overflow (`scrollWidth - innerWidth`) | Uncaught Page Errors | Result |
|---|---|---|---|---|---|---|
| `khmer-celestial` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `khmer-floral-gold` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `royal-garden-cinematic` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `silk-heritage` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `the-digital-yes-wedding` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `emerald-canva-luxe-wedding` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `withjoy-modern-portal` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `bliss-editorial-wedding` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |
| `khmer-golden-canva-inspired-wedding` | Yes (`hasClosing: true`) | Yes (`hasDemoCouple: true`) | Yes | `0px` | `0` | **PASS** |

*Note on console logs during standalone frontend preview (`127.0.0.1:4173` without backend server on `8080`): `/api/v1/templates` proxy falls back gracefully to static catalog bundles without throwing uncaught page errors.*

---

## 2. Mobile-First 6-Tab Guest Portal Viewport Sweep (`320px` – `1920px`)

Route tested: `/templates/khmer-celestial/welcome/guest/demo-guest-sok-vanna`

| Viewport Width (px) | Horizontal Overflow (`px`) | Status |
|---|---|---|
| `320px` | `0` | **PASS** |
| `360px` | `0` | **PASS** |
| `375px` | `0` | **PASS** |
| `390px` | `0` | **PASS** |
| `414px` | `0` | **PASS** |
| `430px` | `0` | **PASS** |
| `768px` | `0` | **PASS** |
| `820px` | `0` | **PASS** |
| `1024px` | `0` | **PASS** |
| `1280px` | `0` | **PASS** |
| `1440px` | `0` | **PASS** |
| `1920px` | `0` | **PASS** |

---

## 3. Accessibility Audit (`@axe-core/playwright`)

- **Tags Checked**: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` on `/templates/khmer-celestial/welcome/guest/demo-guest-sok-vanna` (excluding dynamic canvas color-contrast heuristics).
- **Result**: **`0` critical/serious violations (`portalCritical: []`, `axePortalViolationsCount: 0`)**.
- **Color Contrast Note**: `.welcome-tab-pill` uses `--wh-emerald` (`#17372d`) active fill with `#FFFFFF` label and `min-height: 44px` touch targets; inspected visual screenshots (`guest-seat-390.png`, `guest-program-390.png`, `guest-memories-390.png`) in conversation scratch artifacts.
