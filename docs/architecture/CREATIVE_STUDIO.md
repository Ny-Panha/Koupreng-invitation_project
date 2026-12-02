# Creative Studio

## Architecture decision

The existing template catalog and invitation entitlement services remain the commercial and identity boundary. Prior to this work, catalog entries relied on template-specific React implementations and serialized appearance data in the description. The new path adds a typed document and a version pointer to the existing catalog record. Authored templates use one lazy-loaded React runtime, which reuses the existing gallery and lightbox, program, countdown, gift and RSVP components.

```mermaid
flowchart LR
  Studio[Admin Creative Studio] --> Draft[Draft with revision]
  Draft --> Validation[Server validation]
  Validation --> Version[Immutable template version]
  Version --> Catalog[Existing active template catalog]
  Catalog --> Host[Existing Invitation Studio]
  Host --> Pinned[Invitation pins selected version]
  Pinned --> Guest[Personalized guest page]
  Studio --> Shared[Shared invitation runtime]
  Catalog --> Shared
  Host --> Shared
  Guest --> Shared
```

The baseline was Git `d2ea6de9`. The project runs Vite 8 and React 19 in separate admin and user Docker build contexts, with Spring Boot 4.1.1, Java 25 and MySQL 8. Existing catalogs, preview sessions and the dnd-kit installation are reused. No runtime packages were added.

| Surface | Baseline | Creative Studio behavior |
| --- | --- | --- |
| Catalog | One row with listing metadata and a known renderer code | Same row with an optional active design version |
| Admin authoring | Catalog settings and legacy renderer settings | An editable document with component, asset, style and motion settings |
| Owner Studio | Controls projected from existing template capabilities | Controls projected from the pinned document and verified access |
| Public invitations | Dedicated renderers and the existing guest access flow | A shared renderer for Creative Studio documents and the same guest access flow |

## Document contract

The authoritative component definitions are in [contract-v1.json](../../apps/backend/src/main/resources/creative/contract-v1.json). Admin uses the authenticated HTTP contract. The user app builds with a byte-equivalent generated copy. Update the adapter with `node scripts/ci/sync-creative-contract.mjs`. Frontend CI checks it with the same script and `--check`.

| Field | Role |
| --- | --- |
| `schemaVersion`, `rendererMode` | Explicit compatibility boundary. V1 uses `1` and `creative`. |
| `theme` | Hex background, text and accent tokens with an approved font family. |
| `components` | Ordered component nodes. Each has an ID, type and typed props. A Group can own child nodes. |
| `style`, `responsive` | Allowlisted base, phone, tablet and desktop overrides. Flow layout is the default. Group supports bounded columns and gap. |
| `motion` | Allowlisted preset, duration, delay, timing curve and enter, open or scroll trigger. |
| `opening` | An optional envelope, ceremonial gate or botanical ceremony with localized copy, approved artwork and a bounded duration. The botanical opening uses the ornamental cover and the visible monogram and title blocks in document order. Older documents retain their existing opening. |
| `navigation` | Author-controlled guest section navigation. |
| `host`, `hostCanHide` | Published permission flags. Host override data remains in the existing invitation content envelope. |

V1 limits UTF-8 documents to 48 KiB, 80 components and four component levels. Component IDs are unique and stay stable during edits. Copies get new IDs. Unknown types, properties, bindings and unsafe asset references fail validation. CSS values are derived from bounded types. Text is rendered through React. The runtime uses allowlisted data fields for event title, time, venue, address and story, host name, bride and groom names, and the authorized guest display name.

The starters create editable drafts through the same admin API. Royal Botanical Heritage adds an optional cinematic opening and nine insertable section presets to the same workflow. The catalog price and currency come from the administrator creating the Premium draft. [Creative Studio assets](../assets/CREATIVE_STUDIO_ASSETS.md)

Text components are Heading, Paragraph, Closing and Ceremonial title. Decorative components include Ornament and Monogram scene. Structural and media components include Group, Cover, Ornamental cover, Image, Video, Audio, Gallery, Divider and Spacer. Event components include Event details, Agenda, Venue and directions, Countdown, Family, Dress code and Story. Guest components are RSVP, Gift QR and Guest wishes. Each type's allowed fields, child support and localized names are defined in the canonical contract.

The motion inspector supports fade, rise, slide, scale, reveal and sway. A component plays on render, when scrolled into view, or after the opening. The ceremonial gate animates two halves of its raster door artwork and a separate petal cutout. It displays selectable greeting and event text and supports skip, replay, and reduced motion. Original envelope artwork is retained while the gate is selected.

## Publication, versioning and compatibility

- V60 adds draft data and revision to the existing catalog record, stores immutable versions in `creative_template_versions`, and links invitations to the design version selected at creation or template change. Asset and preset records are independent of both documents.
- Draft edits check the expected revision under a row lock. Validation confirms style and component values, public metadata and licensed assets. A failed publication leaves the existing active version available.
- A publish transaction inserts the version, advances the active pointer, sets the existing catalog status to `ACTIVE` and writes the audit event. A published template can have a newer unpublished draft.
- Active catalog requests return the active version. A fresh marketplace visit revalidates through the existing catalog API and cache policy. Existing invitations and owner previews take their document from the pinned version response.
- Restoring a version as a draft preserves the current publication. Making a prior version active changes what future invitations select. Deactivating the catalog row removes discovery and future selection while retaining historical invitations and versioned asset URLs.
- Legacy template rows, dedicated renderers, aliases and description JSON continue through their existing paths. They have null Creative Studio pointers and require no data backfill. Existing legacy editing remains available for those rows. The existing payment and public guest APIs still own entitlement and guest identity.

## API

The admin endpoints require the existing admin role and use the project API envelope. Base path is `/api/v1/admin/templates/creative`.

| Method and path | Operation |
| --- | --- |
| `GET /contract` | Read supported component, property and asset metadata. |
| `POST /` | Create an unpublished draft and a draft-only catalog row. |
| `GET /{id}`, `PUT /{id}` | Read the current draft or save with `revision`, name and document. |
| `POST /{id}/validate` | Validate a by-value candidate against a server revision. |
| `POST /{id}/publish` | Publish the exact saved revision. |
| `GET /{id}/versions` | List published versions. |
| `POST /{id}/versions/{versionId}/restore` | Restore a draft, or activate the version with `activate=true`. |
| `GET /assets`, `POST /assets`, `PATCH /assets/{id}` | List, upload, rename, organize, favorite and archive reusable assets. |
| `GET /presets`, `POST /presets`, `PATCH /presets/{id}` | List, save, favorite and archive reusable components or groups. |

`CREATIVE_DRAFT_CONFLICT` returns HTTP 409 with the current revision. Duplicate codes return HTTP 409. Invalid documents return HTTP 422 with the offending field path, when available. Blank drafts can be saved. Media uploads use the existing MIME and file-signature checks and storage provider. Uploaded SVG is blocked. Archiving an upload keeps the physical file for pinned versions and removes it from the active library.

## Host modes

| Control | Free | Premium with verified access |
| --- | --- | --- |
| Event, language, hosts, venue, agenda and supported media | Existing Invitation Studio sections projected from the component inventory | Same |
| Accent and approved font | Template defaults | Available when the template grants the corresponding permission |
| Motion preference | Template defaults and device preference | Optional playback control when granted |
| Optional component visibility | Authored default | Admin-permitted components when granted |
| Component insertion, arbitrary styles, code, commerce changes | Admin authoring only | Admin authoring only |

The existing server checks Premium template access on invitation creation and changes. The document allowlist is then checked against the pinned version. Existing static PayWay checkout is governed by its current offer policy. Assigning a Premium price is catalog metadata and does not authorize a new payment offer.

## Administrator workflow

1. Open Templates and choose **Create template**.
2. Choose a blank canvas or starter. Enter the public code, catalog name and event compatibility. Choose Free or Premium and set a catalog price for Premium.
3. Add components from the library. Use Layers to move, duplicate, group or delete them. Select a component to edit style, data binding, or motion.
4. Browse the collections in Assets or upload licensed files. Save a configured component or group from Sections for reuse. In Motion, select the envelope or ceremonial gate, choose the artwork, then open Preview to try it.
5. Save, reload if needed, and validate the draft. Publish from the toolbar when it is ready.
6. Open the published catalog preview. A host can select a compatible design and open it in Invitation Studio. After invitation publication, a personalized link resolves that invitation’s version.

## Adding a reusable component

Add the stable type and allowed properties to the canonical contract. Add a runtime adapter in `CreativeInvitation` and reuse existing business components for transactional interactions. Add localized property names where required. Update the generated contract and extend runtime and server contract tests. New template designs built from that component use the current catalog and need no per-template source changes.

## Operational recovery

A stale draft never overwrites a newer revision. The editor can download its current document on a conflict, then load the authoritative draft for reconciliation. Undo and redo cover in-session document edits. Use version history to recover from a bad publication. The migration is forward-only and requires no changes to old templates. Preserve the V60 tables on a service rollback. The gateway’s Creative Studio preview location allows only the configured admin origin and same-origin frames. Set `CREATIVE_ADMIN_PREVIEW_ORIGIN` to the exact admin origin where the Docker gateway is used.

| Existing invitation or action | Compatibility |
| --- | --- |
| Existing template code or alias | Dedicated legacy renderer and legacy admin controls |
| Existing invitation content and guests | Existing invitation content and authorized guest-link contracts |
| Pinned Creative Studio invitation | Its current version survives later publication, catalog deactivation and rollback |
| Free and Premium access checks | Existing catalog and entitlement services remain the source of access decisions |
