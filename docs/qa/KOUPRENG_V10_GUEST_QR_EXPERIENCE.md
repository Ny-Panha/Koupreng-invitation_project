# KOUPRENG V10 — Guest Access QR vs. Gift KHQR & 6-Tab Mobile Portal

## 1. Strict QR Type Separation

| Property | QR Type A — Event Access QR | QR Type B — Gift / KHQR |
|---|---|---|
| **Purpose** | Opens mobile guest portal & Find Your Seat | Direct bank / KHQR blessing gift transfer |
| **Destination** | `/welcome/:slug?w=...` (or `/templates/:id/welcome` demo) | Bank QR uploaded by event owner (or clearly flagged DEMO card in previews) |
| **UI Labels** | `QR ចូលកម្មវិធី · Event Access QR` (`QrPage.jsx` Tab 3 + `TemplateGuestQrAccessSection.jsx`) | `QR ផ្ញើចំណងដៃ · Gift QR / KHQR` (`TemplateGift.jsx`, `EventWelcomeHubPage.jsx` Tab 4, `InvitationForm.jsx`) |
| **Print & Scan Exports** | High-contrast PNG (`Download PNG`), crisp vector SVG (`Download SVG`), Printable Programme Cover & Entrance Card (`qr-print-card` with quiet zone + error correction level `Q`/`H`) | Uploaded owner KHQR validated by `qrImageValidator.js` (`jsqr` dimension & decode pre-check in Studio) |
| **Demo Safeguard** | Demo templates link to `/templates/:id/welcome` demo portal | Marked `DEMO — NOT A REAL PAYMENT QR`; never generates fake KHQR payment strings |

---

## 2. Mobile-First 6-Tab Guest Portal (`/welcome/:slug`, `/g/:slug/guest/:guestToken`)

Implemented in `apps/frontend-user/src/features/welcome/EventWelcomeHubPage.jsx` and backed by `apps/backend/src/main/java/com/koupreng/backend/welcome/application/WelcomeHubService.java`:

1. **Tab 1 — `កន្លែងអង្គុយ` (Your Seat)**: Displays personalized welcome greeting, assigned Table, Seat, Hall Section, explicit unassigned-seat fallback (never fabricates a table), walking directions when floor-plan coordinates exist, and `InteractiveFloorPlan` (zoom/pan/reset/simplified mobile table list).
2. **Tab 2 — `កម្មវិធីមង្គលការ` (Wedding Programme)**: Day 1 & Day 2 ceremony timeline via `ProgramTimeline` with Khmer/English labels.
3. **Tab 3 — `មុខម្ហូប និងភេសជ្ជៈ` (Food & Drinks)**: Interactive meal-period switcher (`All Meals`, `Day 1 · Dinner`, `Day 2 · Breakfast`, `Day 2 · Lunch`, `Day 2 · Reception`) + allergen pills.
4. **Tab 4 — `ចងដៃ / អំណោយ` (Gift / KHQR)**: Owner bank details, instructions, copy account number, and explicit `DEMO` isolation badge when in preview mode.
5. **Tab 5 — `ពាក្យជូនពរ` (Wishes)**: Read moderated public wishes + submit a new Khmer/English wish.
6. **Tab 6 — `អនុស្សាវរីយ៍` (Memories — Final Main Tab)**: Album filter (`All`, `Day 1`, `Groom's Procession`, `Day 2`, `Couple Portraits`) and responsive lightbox gallery with truthful empty state when no approved photos exist.
- Followed permanently by the non-removable **Mandatory Final Closing section** (`MandatoryClosingSection`).

---

## 3. Privacy & API Hardening Verification

- **No Full Guest List Exposure**: `/api/v1/public/welcome/{slug}/seat-lookup` returns capped search suggestions (`candidateRef`) or verified single-guest matches; internal database IDs are never exposed as authorization tokens.
- **HMAC Opaque Guest Token (`/api/v1/public/welcome/{slug}/guest/{guestToken}?w=...`)**: `WelcomeHubService` issues HMAC-SHA256 signed tokens (`g1.<payload>.<signature>`) verified server-side with constant-time `MessageDigest.isEqual`; raw numeric IDs or forged tokens return HTTP 403.
- **Verified**: `WelcomeAndMemoryIntegrationTests` (`10/10` passed), `qr.test.jsx` (`6/6` passed), `qrContract.test.jsx` (`5/5` passed), and Playwright `v10-acceptance.spec.js` Test 3 (decoded rendered `.kp-v10-qr-frame` PNG pixels using `jsQR` -> confirmed payload contains `/welcome`).
