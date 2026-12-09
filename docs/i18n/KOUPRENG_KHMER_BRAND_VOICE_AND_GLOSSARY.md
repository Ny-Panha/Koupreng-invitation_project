# Koupreng Khmer Brand Voice Guide & Terminology Glossary

**Version:** 4.0  
**Applies to:** `apps/frontend-user`, `apps/frontend-admin`, shared UI components, and public marketing surfaces (`/`, `/templates`, `/pricing`, `/contact`).  
**Standard:** Natural, contemporary Cambodian Khmer written for real Cambodian couples, families, guests, and platform operators — never word-for-word English translation or stiff bureaucratic phrasing.

---

## 1. Core Khmer Writing Principles

1. **Write from intent, not English syntax.** Understand what the user is seeing and trying to do, then write how a thoughtful Cambodian product designer or writer would say it naturally.
2. **Use contemporary Cambodian product register.** Warm and respectful for weddings and guests; clear and helpful for event hosts; concise, calm, and precise for admin operations.
3. **Avoid literal translation traps:**
   - Never use `បុព្វលាភ` for "Premium" -> use `ប្រណីត` (for designs/templates) or `កញ្ចប់ប្រណីត` / `សិទ្ធិប្រណីត`.
   - Never use `សន្លឹកការ` -> use `ធៀបអញ្ជើញ` (general invitations) or `ធៀបការ` (wedding invitations).
   - Never use `ទស្សនិកជនគោលដៅ` for "Target audience" in notifications -> use `អ្នកទទួលគោលដៅ` or `ក្រុមអ្នកទទួល`.
   - Never use `ប៉ុស្តិ៍` for notification "Channel" -> use `មធ្យោបាយផ្ញើ` or `បណ្ដាញផ្ញើ`.
   - Never use `ធនធាន` for API/audit "Resource" -> use `ប្រភេទទិន្នន័យ` or `ផ្នែកប្រព័ន្ធ`.
   - Never use `អ្នកធ្វើសកម្មភាព` for audit "Actor" -> use `អ្នកប្រតិបត្តិ` or `គណនីប្រតិបត្តិ`.
   - Never overuse `តើអ្នកពិតជាចង់...មែនទេ?` or `ដោយជោគជ័យ` on every confirmation/toast -> write concise, natural confirmations (`បានរក្សាទុករួចរាល់`, `លុបភ្ញៀវនេះឬ?`).
4. **Distinguish Loading vs. Downloading:**
   - Loading data (`Loading...`, `Refresh`, `Reload`) -> `កំពុងផ្ទុក...`, `ផ្ទុកឡើងវិញ` (not `ទាញយក`!).
   - Downloading / Exporting (`Download QR`, `Export CSV`) -> `ទាញយក QR`, `ទាញយកជា CSV` or `នាំចេញ CSV`.
5. **Preserve trusted technical & brand terms where Cambodians expect them:**
   - Keep `Koupreng` / `គូព្រេង`, `Telegram`, `ABA PayWay`, `Bakong`, `KHQR`, `QR`, `RSVP`, `PDF`, `CSV`, `Excel`, `Google Maps`, `USD`, `KHR`, `API`, `IP`, `URL`, `ID`, `HTTPS`, `JSON`.
   - Do **not** mix unnecessary English words like `Active`, `Confirm`, `Order`, `User`, `Admin`, `Menu`, `Login`, `Reset Token`, `Moderation`, `Email` (use `អ៊ីមែល` consistently), `Copy`, `Edit`, `View` into Khmer prose.

---

## 2. Voice & Tone by Context

| Context | Audience | Tone Attributes | Example (Natural Khmer) |
|---|---|---|---|
| **A. Public Marketing** (`/`, `/templates`, `/pricing`, `/contact`) | Cambodian couples, families, event planners | Warm, refined, trustworthy, culturally resonant, persuasive without exaggeration | `រៀបចំធៀបការខ្មែរ និងអង់គ្លេសយ៉ាងផ្ចិតផ្ចង់ ផ្ញើជូនភ្ញៀវតាម Telegram រួចតាមដានការឆ្លើយតបបានភ្លាមៗ។` |
| **B. Event Owner Product** (`frontend-user` workspace) | Brides, grooms, family organizers | Friendly, calm, reassuring, clear, action-oriented | `មិនអាចរក្សាទុកការកែប្រែបានទេ។ ទិន្នន័យរបស់អ្នកនៅរក្សាដដែល សូមពិនិត្យការតភ្ជាប់ រួចព្យាយាមម្ដងទៀត។` |
| **C. Admin Operations** (`frontend-admin`) | Staff, operators, master admins | Precise, neutral, concise, unambiguous, explicit on irreversible actions | `បិទគណនី "${name}" ឬ? ម្ចាស់គណនីនេះនឹងមិនអាចចូលប្រើប្រព័ន្ធបានទៀតទេ រហូតដល់មានការបើកដំណើរការវិញ។` |
| **D. Guest-Facing Invitation Chrome** (Public `/w/:slug`, RSVP, wishes, tickets) | Wedding & event guests of all ages | Courteous, warm, culturally respectful, effortless to follow | `សូមអរគុណសម្រាប់ការឆ្លើយតប។ យើងខ្ញុំរីករាយរង់ចាំទទួលស្វាគមន៍លោកអ្នកក្នុងថ្ងៃពិសេស។` |

---

## 3. Approved Koupreng Khmer Terminology Glossary

| Concept (EN) | Approved Khmer Term | Avoid / Deprecated | Notes |
|---|---|---|---|
| Invitation (general) | `ធៀបអញ្ជើញ` | `សន្លឹកការ`, `កាតអញ្ជើញ` | Use `ធៀបការ` specifically in wedding-only contexts |
| Event | `កម្មវិធី` / `ពិធី` | `ព្រឹត្តិការណ៍` (for weddings) | Use `ព្រឹត្តិការណ៍` only for system/audit events (`System Events`) |
| Template | `គំរូធៀប` / `គំរូ` | `គំរូសន្លឹកការ` | Short and natural |
| Premium (template/tier) | `ប្រណីត` / `កម្រិតប្រណីត` | `បុព្វលាភ` | `ប្រណីត` feels refined and natural to Cambodian couples |
| Free | `ឥតគិតថ្លៃ` | `ហ្វ្រី`, `Free` | |
| Guest | `ភ្ញៀវ` / `ភ្ញៀវកិត្តិយស` | — | Use `ភ្ញៀវកិត្តិយស` in guest-facing or celebratory copy; `ភ្ញៀវ` in compact tables/filters |
| RSVP | `ការឆ្លើយតប RSVP` / `បញ្ជាក់ការចូលរួម` | — | Keep `RSVP` alongside clear Khmer action |
| Attending / Confirmed | `ចូលរួម` / `បានបញ្ជាក់ចូលរួម` | `បាទ/ចាស ចូលរួម` | |
| Declined | `មិនអាចចូលរួម` | `អវត្តមាន`, `បដិសេធ` | `អវត្តមាន` sounds like school roll-call; `មិនអាចចូលរួម` is polite and natural |
| Maybe | `ប្រហែលជាចូលរួម` / `មិនទាន់ច្បាស់` | — | |
| Pending | `រង់ចាំ` / `មិនទាន់ឆ្លើយតប` | — | Context-dependent (`រង់ចាំការត្រួតពិនិត្យ` for payments) |
| Check-in | `ចុះឈ្មោះចូលពិធី` / `ស្កេនចូលពិធី` | `Check-in` alone | |
| Seating / Table | `រៀបចំតុអង្គុយ` / `តុ` | — | |
| Delivery / Share | `ការផ្ញើធៀប` / `ចែករំលែក` | `ការដឹកជញ្ជូន` | Never translate "delivery" as physical shipping! |
| Media | `រូបភាព និងតន្ត្រី` / `ឯកសារមេឌា` | `មេឌា` alone where unclear | |
| Budget / Expense | `ថវិកា` / `ចំណាយ` | — | |
| Wedding Gift | `ចំណងដៃ` | `កាដូ` (for cash gifts) | Use `ចំណងដៃ` for Cambodian wedding contributions |
| Analytics / Reports | `ស្ថិតិ និងការវិភាគ` / `របាយការណ៍` | `Analytics` alone | |
| Package / Plan | `កញ្ចប់សេវាកម្ម` / `កញ្ចប់` | `Subscription Package` | |
| Payment / Transaction | `ការទូទាត់` / `ប្រតិបត្តិការ` | `Confirm Payment`, `Order` | Use `ការបញ្ជាទិញ` or `លេខកូដបញ្ជាទិញ` for Order Code |
| Verification | `ការផ្ទៀងផ្ទាត់` | — | |
| Notification | `ការជូនដំណឹង` | — | |
| Profile / Account | `ព័ត៌មានផ្ទាល់ខ្លួន` / `គណនី` | `ប្រវត្តិរូប` (for user account settings, where `ប្រវត្តិរូប` sounds like CV/resume) | `ព័ត៌មានគណនី` or `ព័ត៌មានផ្ទាល់ខ្លួន` is much more natural for app settings |
| Administrator / Staff | `អ្នកគ្រប់គ្រងប្រព័ន្ធ` / `បុគ្គលិក` | `អេដមីន` | Use `អ្នកគ្រប់គ្រង` instead of transliterated `អេដមីន` |
| Permission / Access | `សិទ្ធិប្រើប្រាស់` / `សិទ្ធិ` | — | |
| Password | `ពាក្យសម្ងាត់` | `លេខសម្ងាត់` (mixed inconsistently) | Standardize on `ពាក្យសម្ងាត់` everywhere |
| Email | `អ៊ីមែល` | `Email`, `អុីមែល` (broken NFC/NFD order) | Standardize NFC Unicode `អ៊ីមែល` |
| Draft / Published / Archived | `ព្រាង` / `បានផ្សាយ` / `បានទុកក្នុងបណ្ណសារ` | `ផ្សាយផ្ទាល់` (implies live video stream!) | Use `បានផ្សាយ` or `កំពុងដំណើរការ` instead of `ផ្សាយផ្ទាល់` |
| Load / Refresh | `កំពុងផ្ទុក…` / `ផ្ទុកឡើងវិញ` | `ទាញយកទិន្នន័យ` | Reserve `ទាញយក` for Download/Export |

---

## 4. Khmer Typography & UI Fit Rules

- **Primary UI font:** `Kantumruy Pro` (fallback `Noto Sans Khmer`), **Display:** `Moul` / `Kantumruy Pro`.
- **Line height:** Minimum `1.65`–`1.8` (`--ui-leading-khmer: 1.8`) for Khmer body copy and `>= 1.38` for display headings so upper diacritics (`ិ ី ឹ ឺ ំ ៉ ៊ ័`) and subscripts (`ជើងអក្សរ`) never clip.
- **Animation safety:** Never split Khmer strings into characters (`split("")`). Word/phrase reveal (`split(/(\s+)/)`) must give vertical overflow padding (`padding-block >= 0.25em`) inside masked reveals.
- **No horizontal clipping:** Buttons, tabs, and badges must allow comfortable padding and wrapping on 375px mobile screens without shrinking Khmer font sizes below readable thresholds (`>= 13px`–`14px` for UI labels).

---

## 5. Review & Validation Disclosure Standard

- Every rewrite in V4 undergoes contextual review against the 10-point Copy Quality Rubric (Naturalness, Clarity, Context, Tone, Accuracy, Conciseness, Consistency, Cultural Fit, UI Fit, Actionability).
- Automated checks verify zero accidental English leakage in Khmer mode, interpolation placeholder parity, and rendering across viewports.
- **Human native-speaker review disclosure:** Unless explicitly confirmed by a human native Cambodian reviewer outside this session, final reports must honestly disclose that edits were performed and reviewed by AI without external human native proofreading.
