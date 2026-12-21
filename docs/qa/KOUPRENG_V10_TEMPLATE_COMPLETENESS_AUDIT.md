# KOUPRENG V10 — Template Completeness Audit & Capability Matrix

**Audit Scope:** All active wedding and non-wedding templates in `apps/frontend-user` and Admin Creative Studio (`apps/frontend-admin`), revalidated after Koupreng V10 implementation (`2026-12-15`).

---

## 1. Centralized V10 Architecture Summary

Instead of duplicating demo fixtures across individual template layouts, V10 introduces:
- **Single Demo Fixture:** `apps/frontend-user/src/features/templates/data/khmerWeddingDemoV10.js` (`buildV10WeddingDemoFields`, `DEMO_GUESTS`, `DEMO_FLOOR_PLAN`, `DEMO_EVENT_MENU_V1`, `DEMO_WISHES`, `DEMO_GIFT_ACCOUNTS`, `DEMO_MEMORIES_ALBUMS`, `DEMO_CLOSING_CONTENT`, `DEMO_WELCOME_HUB_DATA`).
- **Universal Shared V10 Sections:** `apps/frontend-user/src/features/templates/shared/v10/`:
  - `TemplateWishesSection.jsx` — Browsable public wishes + blessing submission anchor.
  - `TemplateGuestQrAccessSection.jsx` — Event Access QR (`QR Type A`) linking to `/welcome/:slug?w=...` or `/templates/:id/welcome`.
  - `TemplateMemoriesSection.jsx` — Day-based and ceremony-based album preview & lightbox.
  - `MandatoryClosingSection.jsx` — Protected non-removable final closing section (Khmer thank-you heading, `InvitationBranding` logo, closing message, configured social icons only, dynamic copyright year).
- **Strict Demo Isolation Guard:** `apps/frontend-user/src/features/templates/experience/config/templateExperienceContent.js` applies V10 demo fallbacks **only** when `!hasHostContent` on wedding templates. Hosted invitations (`hasHostContent === true`) with empty gift lists resolve to `gift: []` so demo bank accounts never appear on customer invitations.

---

## 2. Template Completeness Matrix

### 2.1 Active Wedding Templates

| Template Code | Visual Identity Preserved | Invite & Parents | Venue & Dates | 2-Day Programme | Menu (`day1-dinner`..`day2-reception`) | RSVP | Gift / KHQR (`DEMO` marked) | Guest Access QR (`Type A`) | Find Your Seat Portal | Wishes | Memories | Mandatory Closing | Studio Editing |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `khmer-floral-gold` | Warm gold & floral | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `royal-garden-cinematic` | Botanical crimson & gold | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `khmer-celestial` | Celestial botanical | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `silk-heritage` | Traditional Khmer silk | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `the-digital-yes-wedding` | Obsidian & amber editorial | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `emerald-canva-luxe-wedding` | Deep emerald & gold | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `withjoy-modern-portal` | Modern portal editorial | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `bliss-editorial-wedding` | Ivory & botanical serif | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `khmer-golden-canva-inspired-wedding` | Golden ornamental gate | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Creative Builder Docs (Palace / Botanical / Custom) | Authorable tokens & scenes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS (Locked) | PASS |

### 2.2 Non-Wedding Templates (Preserved & Isolated)

| Template Code | Event Category | Isolation Check | Status |
|---|---|---|---|
| `housewarming-golden-residence` | Housewarming | No Khmer wedding rituals or couple V10 wedding demo | PASS (Verified in Vitest & Playwright) |
| `engagement-elegance` | Engagement | No Sompeas Ptem / Kat Sork wedding-only rituals leaked | PASS (Verified in Vitest & Playwright) |
| `la-vie` | Birthday | Isolated birthday flow & tests intact | PASS (`LaVieLayout.test.jsx`) |
| `template-boilerplate` / `event-essential` | General Event | Minimal section contract preserved | PASS (`studioTemplateProfile.test.js`) |

---

## 3. Structural Lock Verification (`CLOSING`)

1. **Invitation Studio (`InvitationForm.jsx`)**: Renders `"ផ្នែកបញ្ចប់ — មិនអាចលុបបាន"` / `"Final Closing Section — Required"` badge with editable text and social URLs (`contact.telegram`, `contact.tiktok`, `contact.facebook`, `contact.instagram`); exposes no hide/delete control.
2. **Admin Creative Studio (`CreativeStudio.jsx`, `CreativeComponents.jsx`, `CreativeInspector.jsx`)**: Disables layer hide toggle (displays lock icon) and disables delete button when `node.type === "CLOSING"`; hides `style.hidden` and `hostCanHide` controls; locks native `closing` checkbox ON. Verified by `CreativeStudio.test.jsx`.
3. **Backend Contract (`CreativeTemplateContract.java`)**: Rejects `style.hidden: true`, `responsive.*.hidden: true`, `hostCanHide: true`, and `nativeVisibility.closing: false`. Verified by `CreativeTemplateContractTests`.
