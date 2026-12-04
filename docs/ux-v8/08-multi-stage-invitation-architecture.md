# V8.1 Multi-Stage Invitation Architecture

## Single Document & Publication Model
All three visitor stages live inside one `schemaVersion: 1` template document validated identically across [contract-v1.json](../../apps/backend/src/main/resources/creative/contract-v1.json), [CreativeTemplateContract.java](../../apps/backend/src/main/java/com/koupreng/backend/template/application/CreativeTemplateContract.java), [creativeDocument.js](../../apps/frontend-user/src/features/templates/creative/creativeDocument.js), and [creativeEditor.js](../../apps/frontend-admin/src/features/templates/creative/creativeEditor.js). Every edit continues to share one template record, one draft/version publication lifecycle, and one public invitation URL (`/templates/:code` or `/invitations/:slug`).

## Schema Extension (Additive & Backward-Compatible)
- **Top-level `experience` object (optional):** Stores `{ activeStage, flow }`, allowing Studio and preview clients to preserve composer stage navigation without breaking legacy documents that omit `experience`.
- **Extended `opening` object:** Adds `"delay"`, `"stagger"`, `"easing"`, `"coverExit"` (`fade`, `zoom`, `slide-up`, `flip`), `"contentEntrance"` (`fade`, `rise`, `reveal`, `scale`), `"particleEffect"` (`none`, `gold-dust`, `petals`, `sparkles`), `"reducedMotionFallback"`, `"audioUrl"`, and `"audioOnOpen"`.
- **Component-level `stage` metadata (optional):** Components accept `stage: "cover" | "content"`. Legacy components omit `stage` and resolve deterministically via `resolveNodeStage(...)` (`PALACE_STAGE`, `PALACE_LAYER`, `ORNAMENTAL_COVER`, `MONOGRAM_SCENE` default to `cover`; all body sections default to `content`).
- **`publicationDocument(...)` parity:** `CreativeTemplateContract.publicationDocument(...)` strips temporary editor-only metadata while retaining `opening` and `experience` on published native and creative versions.

## Zero-Migration Upgrade Path
- Existing Flyway migrations remain untouched.
- Existing `creative` and native templates (`khmer-celestial`, `khmer-floral-gold`, `royal-garden-cinematic`, `creative-botanical-heritage`, `creative-pink-palace-editorial`) load into the Multi-Stage Studio without destructive schema conversion.
