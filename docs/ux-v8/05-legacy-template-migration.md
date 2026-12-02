# KOUPRENG V8.0 — ATELIER SIGNATURE
## Legacy Template Migration Architecture (`05-legacy-template-migration.md`)

**Backend Service:** [LegacyTemplateMigrationService.java](file:///d:/Koupreng-invitation_project/apps/backend/src/main/java/com/koupreng/backend/template/application/LegacyTemplateMigrationService.java)  
**Studio API:** [CreativeTemplateService.java](file:///d:/Koupreng-invitation_project/apps/backend/src/main/java/com/koupreng/backend/template/application/CreativeTemplateService.java), [CreativeTemplateController.java](file:///d:/Koupreng-invitation_project/apps/backend/src/main/java/com/koupreng/backend/admin/api/CreativeTemplateController.java)  
**Compatibility Bridge:** [InvitationService.java](file:///d:/Koupreng-invitation_project/apps/backend/src/main/java/com/koupreng/backend/invitation/application/InvitationService.java)  
**Unit Verification:** [LegacyTemplateMigrationServiceTests.java](file:///d:/Koupreng-invitation_project/apps/backend/src/test/java/com/koupreng/backend/template/application/LegacyTemplateMigrationServiceTests.java)

---

## 1. Zero-Data-Loss Migration Contract

Legacy templates (`khmer-celestial`, `silk-heritage`, `royal-garden-cinematic`, `khmer-floral-gold`, `koupreng-demo-wedding`, etc.) exist in `templates` with `creative_draft_json = NULL` and `creative_active_version_id = NULL`. `apps/frontend-user` checks `tpl?.creativeVersionId != null` to determine whether to mount `CreativeInvitation` or dedicated legacy React layouts (`KhmerCelestialLayout`, `SilkHeritageLayout`, etc.).

### How Safety Is Guaranteed
1. **Idempotent Pessimistic-Locked Conversion (`ensureCreativeDraft`):** When any legacy template is opened (`GET /api/v1/admin/templates/creative/{id}`), locked for save/restore, duplicated (`POST .../duplicate`), or batch-migrated (`POST .../migrate-legacy`), `LegacyTemplateMigrationService` locks the row with `findForUpdate`, converts legacy `description` config + theme columns + enabled sections into a valid V1 Creative Studio document stored in `creative_draft_json`, and initializes `creative_draft_revision = 1` + `creative_draft_name`. Repeated calls are strict no-ops.
2. **Active Publication Preservation:** Migration **never** writes `creative_active_version_id` or overwrites `description` or `status`. Existing active templates and all live user invitations remain 100% pixel-identical in `frontend-user` until an administrator explicitly publishes a new Creative Studio revision.
3. **New Invitation Compatibility (`InvitationService.assignTemplate`):** Allows assigning active legacy templates that have migrated `creative_draft_json` while `creative_active_version_id == NULL`, without throwing `"Template has no active publication"`, while keeping strict publish gating on newly created `creative-*` drafts.
4. **Safe Deletion Guard (`AdminManagementService.deleteTemplate`):** Blocks deleting any template referenced by active user invitations (`countByTemplateIdAndDeletedFalse > 0`) or retaining published `creative_active_version` history (returning `409 Conflict` directing deactivation instead), while allowing unused drafts and duplicates to be deleted safely.

---

## 2. Legacy Mapping Rules

- **Palette & Contrast:** Normalizes `primaryColor`, `secondaryColor`, and `backgroundColor` from legacy JSON (`description`) or table columns into strict `#rrggbb` hex values, guaranteeing minimum contrast polarity if background/ink luminance collide.
- **Typography:** Maps Khmer/Latin font hints (`Moul`, `Kantumruy Pro`, `Battambang`, `Cormorant Garamond`, `Playfair Display`, `Cinzel`, etc.) onto allowlisted `contract-v1.json` font identifiers.
- **Opening Ceremony:** Maps legacy styles onto `ceremonial-gate`, `botanical-cinematic`, or `envelope` paired with verified built-in `/creative-assets/*.webp` artwork.
- **Component Tree:** Maps legacy `enabledSections`/`sections` cleanly onto V1 contract nodes (`ORNATE_COVER`/`HERO_COVER`, `MONOGRAM`/`TITLE_LOCKUP`, `STORY`, `FAMILY`, `EVENT_DETAILS`, `SCHEDULE`, `COUNTDOWN`, `GALLERY`, `DRESS_CODE`, `MAP`, `BANK_QR`, `RSVP`, `WISHES`, `CLOSING`), passing `CreativeTemplateContract.validate(doc, true, ...)` before persistence.
