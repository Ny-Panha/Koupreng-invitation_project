# KOUPRENG V10 — Khmer Content, Cultural Fidelity & Typography Verification

## 1. Cultural Grounding Summary

Koupreng V10 wedding fixtures and Studio labels align with Cambodian wedding conventions and official cultural terminology:
- **Two-Day Khmer Wedding Separation (`khmerWeddingDemoV10.js`)**:
  - **Day 1 (`ថ្ងៃសៅរ៍ ទី១៦ ខែមករា ឆ្នាំ២០២៧`)**: Afternoon & evening family arrival, Krong Peali (`ពិធីសែនក្រុងពាលី`), Buddhist blessing (`ពិធីសូត្រមន្ត`), and family dinner (`ពិសាអាហារពេលល្ងាច និងជួបជុំក្រុមគ្រួសារ`).
  - **Day 2 (`ថ្ងៃអាទិត្យ ទី១៧ ខែមករា ឆ្នាំ២០២៧`)**: Morning welcome (`០៦:០០ AM`), Groom's gift procession (`ពិធីហែជំនូន`), ancestor offerings (`ពិធីសែនដូនតា និងការប្រគល់ជំនូន`), Phka Sla & ring exchange (`ពិធីផ្កាស្លា និងពិធីប្តូរចិញ្ចៀន`), Kat Sork (`ពិធីកាត់សក់`), Sompeas Ptem & wrist-tying (`ពិធីសំពះផ្ទឹម និងចងដៃ`), Bangvil Popil & Barch Phka Sla (`ពិធីបង្វិលពពិល និងបាចផ្កាស្លា`), Preah Thong & Neang Neak (`ពិធីព្រះថោងតោងស្បៃនាងនាគ`), lunch, evening wedding reception (`០៥:៣០ PM`), and Khmer wedding music / Roam Vong (`ភ្លេងការខ្មែរ និងរាំវង់`).
- **MCFA Cultural Rule Preserved**: Sompeas Ptem (`ពិធីសំពះផ្ទឹម និងចងដៃ`) appears strictly inside the Wedding Programme on Day 2 and is **never** inserted into `engagement-elegance` or non-wedding fixtures.
- **Editability**: Hosts can add, remove, reorder, and rename all ordinary ceremonies inside `WeddingProgramEditor.jsx`.

---

## 2. Standardized Fictional Two-Day Wedding Demo Fixture

- **Couple**: `សុខ ដារ៉ា` (Sok Dara) & `កែវ ធីតា` (Keo Thida)
- **Groom's Parents**: `លោក សុខ សំណាង និង លោកស្រី ជា សុភាព`
- **Bride's Parents**: `លោក កែវ វុទ្ធី និង លោកស្រី លី ម៉ាលីស`
- **Venue (Clearly Marked Demo)**: Battambang fictional demo hall (`សាលមង្គលគំរូ សុភមង្គល បាត់ដំបង (ទីតាំងគំរូ)`), never presented as a real commercial business.
- **Menu Coverage (`DEMO_EVENT_MENU_V1`)**: Grouped across `day1-dinner`, `day2-breakfast`, `day2-lunch`, and `day2-reception` with Khmer-first item names, descriptions, and allergen hints.
- **Demo Payment Guardrail**: Gift QR cards in demo templates render an explicit `"DEMO — NOT A REAL PAYMENT QR"` / `"គំរូបង្ហាញ — មិនមែនជា QR ទូទាត់ពិតទេ"` badge and never fabricate producible KHQR settlement strings.

---

## 3. Typography & Asset Practices

- **Khmer & Latin Pairing**: Uses clean Unicode-compliant Khmer typography (`Noto Sans Khmer`, `Noto Serif Khmer`, `Kantumruy Pro`, `Moul`, `Angkor`) paired with `Inter` / `Cormorant Garamond` / `Work Sans` without inappropriate letter-spacing across Khmer script.
- **Ornaments & Licensing Integrity**: All template frames, emblems, and closing motifs reuse existing verified project assets (`/images/...`, `/creative-assets/...`, SVG geometry) with zero scraped third-party proprietary artwork.
