# Koupreng V4 — Traceable Khmer & Bilingual Copy Inventory

**Audit Date:** 2026-12-09  
**Scope:** Complete source audit of `apps/frontend-user/src` and `apps/frontend-admin/src` (non-test source files).  
**Method:** Automated AST/regex scan across all `.js`, `.jsx`, `.ts`, `.tsx`, and `.json` source files containing Khmer Unicode (`[\u1780-\u17FF]`) or localization helpers (`useBackendMessages`, `useUiCopy`, `useT`, `useAdminLanguage`, `copy(km, en)`, `isKm`/`isEn`), followed by contextual review by route and feature module.

---

## 1. Inventory Coverage Summary

| Application | Source Files with Khmer | Matching Khmer Lines | Localization Architecture |
|---|---:|---:|---|
| `apps/frontend-user` | 346 files | 7,181 lines | `useLanguageStore` (`km` default / `en`), `useBackendMessages` + `LOCAL_MESSAGES` (`messagesDictionary.js`, `marketingMessages.js`, `operationsMessages.js`, `profileMessages.js`, `workspaceMessages.js`), `useUiCopy()`, inline `copy(km, en)` |
| `apps/frontend-admin` | 76 files | ~1,300+ lines | `AdminLanguageProvider` (`ADMIN_DICTIONARY` in `km`/`en` via `t(path, fallback, replacements)`), inline `isEn ? ... : ...` and `copy(en, km)` |

---

## 2. Routes & Modules Audited

### A. `apps/frontend-user` Routes & Feature Modules
1. **Public Marketing & Metadata**: `/`, `/templates`, `/pricing`, `/contact`, `/venues`, `/venues/:id`, `Header.jsx`, `Footer.jsx`, `MarketingMetadata.jsx`, `index.html`, `ChatBot.jsx`, `SupportWidget.jsx`, `NotFoundPage.jsx`
2. **Authentication & Account**: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/app/profile`, `/app/password`, `AuthLayout.jsx`, `SocialAuthButtons.jsx`, `AccountSettingsLayout.jsx`, `ProfilePhotoEditorModal.jsx`
3. **Host Shell & Navigation**: `HostShell.jsx`, `HostNav.jsx`, `DisplayPreferences.jsx`, `ScrollToTop.jsx`
4. **Events & Onboarding**: `/app/events`, `/app/events/new`, `/app/events/:eventId`, `/app/events/:eventId/details`, `EventCreatePage.jsx`, `EventDetails.jsx`, `EventCalendar.jsx`, `EventCard.jsx`, `EventSpotlight.jsx`, `EventDeleteModal.jsx`, `EventTeamPanel.jsx`, `EventTimelineSection.jsx`, `LocalizedEventEditor.jsx`
5. **Invitation Studio & Preview**: `/app/events/:eventId/invitation`, `/app/events/:eventId/preview`, `InvitationForm.jsx`, `LivePhoneSimulator.jsx`, `InvitationPreviewFeature.jsx`, `WeddingBuilderFeature.jsx`, `TemplateChooser.jsx`, `WeddingProgramEditor.jsx`, `SaveTheDateEditor.jsx`, `FamilyDesignEditor.jsx`, `CinematicIntroEditor.jsx`, `InvitationStyleEditor.jsx`, `FloralPresentationEditor.jsx`, `RoyalGardenSceneEditor.jsx`, `StudioEventFields.jsx`, `StudioFontPreview.jsx`, `IllustratedMapDesignerModal.jsx`, `SpotifyMusicPicker.jsx`, `wordingPresets.js`
6. **Guest CRM, RSVP, Delivery, Seating, Check-in, Tickets & Wishes**: `/app/events/:eventId/guests`, `/rsvp`, `/delivery`, `/seating`, `/check-in`, `/wishes`, `GuestsPage.jsx`, `GuestTable.jsx`, `GuestFormDialog.jsx`, `GuestImportModal.jsx`, `GuestQrModal.jsx`, `RsvpDashboardPage.jsx`, `InvitationDeliveryManager.jsx`, `SeatingFloorPlan.jsx`, `InvitationCheckInPage.jsx`, `QrCameraScanner.jsx`, `TicketDesigner.jsx`, `TicketModal.jsx`, `WishesPage.jsx`, `PublicRsvpForm.jsx`
7. **Budget, Gifts & Financial Reports**: `/app/events/:eventId/budget`, `/gifts`, `/reports`, `BudgetPage.jsx`, `ExpenseFormModal.jsx`, `ExpenseTable.jsx`, `GiftsFeature.jsx`, `GiftRecordForm.jsx`, `GiftTable.jsx`, `ReportsPage.jsx`, `ReportFinancialOverview.jsx`
8. **Media, AI Assistant, Teams, Notifications & Subscriptions/Payments**: `/app/events/:eventId/media`, `/assistant`, `/app/notifications`, `/app/packages`, `/app/payments`, `/app/organizations`, `InvitationMediaManager.jsx`, `AiAssistantPage.jsx`, `useAiAssistant.js`, `aiAssistantConstants.js`, `NotificationsPage.jsx`, `TelegramNotificationSettings.jsx`, `SubscriptionPackagesPage.jsx`, `PackageComparison.jsx`, `PaidTemplatesPage.jsx`, `PaymentHistoryPage.jsx`, `PaymentQrCard.jsx`, `PaymentReceiptPage.jsx`, `PaymentSuccessPage.jsx`, `PaymentCancelPage.jsx`, `TemplateCheckoutPage.jsx`, `OrganizationPage.jsx`, `OrganizationDetailPage.jsx`, `accessCopy.js`, `UpgradeFeatureDialog.jsx`
9. **Templates Gallery & Guest-Facing Platform Labels**: `TemplateGrid.jsx`, `PublicTemplateCard.jsx`, `TemplateQuickPreviewModal.jsx`, `BrowseTemplatesFeature.jsx`, `TemplateDemoFeature.jsx`, `templatesData.js`, `templatePresentation.js`, `invitationLabels.js`, `templateExperienceContent.js`, `FloatingActionBar.jsx`, `TemplateOpeningGate.jsx`, `TemplateRsvp.jsx`, `TemplateGift.jsx`, `PublicInvitationFeature.jsx`
10. **Shared UI & Validation**: `ConfirmDialog.jsx`, `CrudDialog.jsx`, `EmptyState.jsx`, `ErrorState.jsx`, `LoadingState.jsx`, `Modal.jsx`, `Pagination.jsx`, `RouteErrorBoundary.jsx`, `SearchableSelect.jsx`, `SearchInput.jsx`, `StatusBadge.jsx`, `DatePicker.jsx`, `TimePicker.jsx`, `eventPlaceholders.js`

### B. `apps/frontend-admin` Routes & Feature Modules
1. **Shell, Navigation, Auth & Shared UI**: `AdminLayout.jsx`, `AdminSidebar.jsx`, `adminNavigation.js`, `AdminLanguageProvider.jsx`, `LoginPage.jsx`, `AdminNotFoundPage.jsx`, `CommandPalette.jsx`, `ConfirmDialog.jsx`, `DetailDrawer.jsx`, `AdminModal.jsx`, `AdminSkeleton.jsx`, `AdminUI.jsx`, `States.jsx`, `DatePicker.jsx`, `TimePicker.jsx`, `Toast.jsx`, `format.js`
2. **Dashboard**: `/dashboard`, `AdminDashboardPage.jsx`, `ActionCenterPanel.jsx`, `AnimatedTrendChart.jsx`, `ConversionHealthBox.jsx`, `CoreMetricsBox.jsx`, `EventBreakdownPanel.jsx`, `LiveTickerBanner.jsx`, `RecentInvitationsCard.jsx`
3. **Users & Access**: `/users`, `/users/:userId`, `AdminUsersFeature.jsx`, `AdminUserDetailFeature.jsx`, `CustomerAccessDialog.jsx`
4. **Invitations Moderation**: `/invitations`, `AdminInvitationsFeature.jsx`
5. **Templates & Creative Studio**: `/templates`, `/templates/new`, `/templates/:templateId`, `AdminTemplatesFeature.jsx`, `AdminTemplateEditPage.jsx`, `CreativeStudio.jsx`, `CreativeStudioCanvas.jsx`, `CreativeCreation.jsx`, `CreativeLibrary.jsx`, `CreativeInspector.jsx`, `CreativeComponents.jsx`, `CreativeFontStudioPanel.jsx`
6. **Packages, Subscriptions & Payments**: `/packages`, `/payments`, `AdminPackagesFeature.jsx`, `CustomerSubscriptionsTab.jsx`, `PackageEditorModal.jsx`, `packageCatalogMeta.js`, `AdminPaymentsFeature.jsx`
7. **Reports, Notifications, Operations, Support, System Logs, API Monitor & Telegram**: `/reports`, `/notifications`, `/operations`, `/support`, `/system-logs`, `/dev/api-monitor`, `/telegram`, `AdminReportOverview.jsx`, `reportConstants.js`, `reportModel.js`, `reportWorkspace.js`, `AdminNotificationsFeature.jsx`, `AdminOperationsFeature.jsx`, `AdminSupportFeature.jsx`, `AdminSystemLogsFeature.jsx`, `ApiMonitorFeature.jsx` (+ subpanels), `MiniApp.jsx`

---

## 3. Systemic Khmer Copy Issues Identified

| Issue Category | Examples Found in Codebase | Root Cause | Fix Applied in V4 |
|---|---|---|---|
| **Literal English-to-Khmer translation** | `សន្លឹកការ` (stiff/archaic for wedding card), `គំរូបុព្វលាភ` ("បុព្វលាភ" = legal privilege for "Premium"), `ដកស្លាកយីហោចេញ` ("Remove branding"), `ទស្សនិកជនគោលដៅ` ("Target audience" = TV/concert audience), `ប៉ុស្តិ៍` ("Channel" = TV station), `ធនធាន` ("Resource" = natural resource), `អ្នកធ្វើសកម្មភាព` ("Actor") | Word-by-word translation of software/English terms | Rewritten using natural Cambodian product terms: `ធៀបអញ្ជើញ` / `ធៀបការ`, `គំរូប្រណីត`, `ប្រើឈ្មោះម៉ាកផ្ទាល់ខ្លួន`, `អ្នកទទួលគោលដៅ`, `មធ្យោបាយផ្ញើ`, `ប្រភេទទិន្នន័យ`, `អ្នកប្រតិបត្តិ` |
| **Unnecessary English words inside Khmer UI** | `គណនី Active`, `Confirm Payment សម្រាប់ Order`, `RSVP Conversion`, `Check-in Rate`, `Telegram Delivery`, `កំណត់ស្ថានភាព Moderation`, `បន្ថែម Subscription Package ថ្មីសម្រាប់ User`, `លេខកូដ Reset Token`, `មុខងារ Login ជាមួយ Google`, `បិទបាំង PII` | Unlocalized admin keys and mixed developer jargon | Natural Khmer operational wording (`គណនីកំពុងប្រើ`, `បញ្ជាក់ការទូទាត់សម្រាប់ការបញ្ជាទិញ`, `អត្រាឆ្លើយតប RSVP`, `អត្រាស្កេនចូលពិធី`, `លេខកូដកំណត់ពាក្យសម្ងាត់ថ្មី`, `ចូលគណនីតាម Google`, `លាក់ព័ត៌មានផ្ទាល់ខ្លួន`) |
| **Robotically phrased questions & confirmations** | `តើអ្នកពិតជាចង់លុបកម្មវិធីនេះមែនទេ?`, `តើអ្នកពិតជាចង់ Confirm Payment...?`, `ដោយជោគជ័យ`, `បរាជ័យក្នុងការធ្វើបច្ចុប្បន្នភាព` | Translated "Are you sure you want to...?" and "...successfully" templates | Direct, calm Cambodian phrasing (`លុបកម្មវិធីនេះឬ?`, `បញ្ជាក់ការទូទាត់សម្រាប់...`, `បានរក្សាទុករួចរាល់`, `មិនអាចកែប្រែបានទេ`) |
| **Inconsistent terms for same concept** | `ពាក្យសម្ងាត់` vs `លេខសម្ងាត់`; `ផ្សាយផ្ទាល់` vs `ផ្សព្វផ្សាយ` vs `បោះផ្សាយ`; `ទាញយក` (used for both "Load" and "Download/Export"); `សន្លឹកការ` vs `សំបុត្រអញ្ជើញ` vs `ធៀបការ` | Multiple authors over time without a central glossary | Standardized across both apps: `ពាក្យសម្ងាត់` (Password), `ផ្សាយ` / `បិទការផ្សាយ` (Publish/Unpublish), `ផ្ទុក` (Load) vs `ទាញយក` (Download/Export), `ធៀបអញ្ជើញ` / `ធៀបការ` |
| **Bilingual slash strings instead of locale-aware copy** | `Invitation Copy / ខ្លឹមសារសំបុត្រអញ្ជើញ`, `Formal / ផ្លូវការ` in `aiAssistantConstants.js` | Hardcoded dual-language strings bypassing `lang` switch | Converted to proper locale-aware `km` / `en` rendering |
| **Non-actionable error messages** | `មិនអាចរក្សាទុកបានទេ`, `ការកែប្រែបរាជ័យ`, `បរាជ័យក្នុងការធ្វើបច្ចុប្បន្នភាព` | Generic failure strings with no recovery guidance | Rewritten to explain what happened and next action (`មិនអាចរក្សាទុកបានទេ។ សូមពិនិត្យការតភ្ជាប់អ៊ីនធឺណិត រួចព្យាយាមម្ដងទៀត។`) |
| **Admin `copy()` argument order & missing translations** | `AdminTemplatesFeature.jsx` / `CreativeLibrary.jsx` had `copy("Open in Studio:", "បើកក្នុងស្ទូឌីយោ៖")` (`en, km`) and some missing Khmer in `CustomerAccessDialog`, `AdminOperationsFeature`, `AdminSupportFeature` | Mixed `copy(en, km)` helpers vs `t()` | Audited every call site in admin to ensure clean `km` when `lang === "km"` and `en` when `lang === "en"` |

---

## 4. User-Generated Content Boundary (Preserved Untouched)

Per policy, the following remain completely untouched:
- Customer couple names, guest names, personal invitation messages, wishes, notes, and custom event descriptions stored in user drafts or backend records.
- Seeded example names inside template previews where they represent sample couple personas (only platform-owned labels, instructions, and UI chrome are updated).
- Backend API contracts, route paths, package codes, entitlement rules, and USD/KHR separation.

---

## 5. Implementation & Post-Edit Verification Summary

- **Terminology & Copy Standardization Completed Across Both Apps:** Unified platform-owned Khmer terminology on `ធៀបអញ្ជើញ` / `ធៀបការ`, `គំរូប្រណីត`, `ពាក្យសម្ងាត់`, `ផ្សាយ`, `ផ្ទុក`, `ទាញយក`, and removed robotically translated confirmations (`តើអ្នកពិតជាចង់...`, `ដោយជោគជ័យ`), unnecessary English jargon inside Khmer UI, and Khmer spelling errors (`រចនាឌីជីថលដោយ`, `KHQR ផ្ញើចំណងដៃ`, `ពិសាភោជនាហារ`, `សូមគោរពអញ្ជើញ`, `សិរីសួស្ដីអាពាហ៍ពិពាហ៍`).
- **KOUPRENG V4 Public Website Elevation (`/`, `/templates`, `/pricing`, `/contact`):** Fixed `.rb-word-mask` vertical padding (`padding-block: 0.34em; margin-block: -0.34em`) to prevent clipping on Khmer vowel/subscript stacks during `SplitText` reveals, added composited silk aura breathing motion with reduced-motion guards, refined dark-mode card/table/pill contrast and tactile press states, and aligned document `<title>` + OpenGraph/Twitter metadata in `index.html` and `ScrollToTop.jsx`.
- **Automated & Headless Browser Verification:** ESLint, Vitest unit/integration suites (`apps/frontend-user`: 283/283 test files, 2,188/2,188 tests passing under `--maxWorkers=2`; `apps/frontend-admin`: 43/43 test files, 202/202 tests passing), Vite production builds for both apps, and Playwright Chromium checks across desktop (`1440×900`), mobile (`390×844`), `km`/`en`, and light/dark modes passed after final edits.
- **Editorial Review Disclosure:** All Khmer copy rewrites and terminology checks were conducted by AI editorial analysis rather than an external human native Cambodian reviewer.
