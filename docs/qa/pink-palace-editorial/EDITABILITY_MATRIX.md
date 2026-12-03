# Pink Palace Editorial editability

The Admin draft and published version share `creative/contract-v1.json`. Admin sends the validated document through the trusted preview channel to the User app, which runs the same `CreativeInvitation` renderer used for catalog previews, User Studio and pinned public invitations. Times and names in the sequence are live text.

| Area | Creative Studio control | Host and guest behavior |
| --- | --- | --- |
| Identity and package | New template wizard, Settings and catalog status. Pick Pink Palace Editorial as the starter. | Public discovery resolves an active catalog code and version. Hosts need Premium entitlement. |
| Opening text and timeline | Motion panel. Edit Khmer and English title/action, duration, position scrub and checkpoints. Select `PALACE_STAGE` for invitation wording, caption, perspective, door angles, timing and easing. | Guest gesture starts the sequence. Skip and reduced motion open the details directly. Replay remains available. |
| Architecture, paper and flowers | `PALACE_LAYER` asset picker, placement, offsets, rotation, width, opacity and visibility. The two leaves, arch, crest and side bouquets are separate nodes. `PALACE_STAGE` exposes the opening plate, corner flowers, garland and floral accent images. | The paper and palace arch stay fixed while the details scroll through the opening and fade into the paper at the top and bottom. |
| Initials and names | `PALACE_MONOGRAM` font, script, per-letter text, placement, rotation, layout, ornament, optional image and color. | Khmer and English short names are editable under Design & Cover in User Studio. Empty short names fall back to the corresponding display name. Initials use grapheme segmentation. |
| Family and wording | Select the formal section's heading, parents, wording, divider and date components independently. | The event supplies family names, date, time and place. A demo fixture supplies sample content in catalog and Admin preview. |
| Countdown | `COUNTDOWN` heading and completed text in both languages; normal node layout and motion controls. | Uses the real event timestamp. The expired view uses the completed message. |
| Gallery | `GALLERY` asset slots, heading and visibility. | Synthetic portraits are demo-only. Hosted photos use the owner's gallery and shared viewer. |
| Ceremony schedule | `SCHEDULE` heading, style and motion; configured event rows use the existing ceremony icon identifiers. | Hosts change rows, labels, time and ceremony icon through the existing schedule editor. The renderer alternates rows over the rose-colored path. |
| Venue and gift | `MAP` embed toggle, direction label and heading. `BANK_QR` title and caption. | A map is loaded on guest request and directions use validated URLs. Gift details come from configured owner data. |
| Letter, wishes, RSVP | `CLOSING`, `WISHES`, `RSVP` placement and permitted text/style fields, including visibility where allowed. | Existing public RSVP and moderated wishes services own submissions and visibility. |
| Music and navigation | Stage audio asset, track title and artist, on-open, loop, volume. Global navigation switch. | Guests control play, pause and mute. Section links follow the visible authored sections. |
| Reusable compositions | `Sections → Pink Palace` offers the opening, initials, column, cornice, formal invitation, countdown, gallery and schedule. In a blank design select Palace Editorial in Motion to use the opening. | Presets are copied into the active editable document. |

The inspector exposes authored slots and transforms. It does not have a path, vector-anchor or 3D model editor. The ceremony drawings are selected by icon key. Capability and coverage findings from real browser verification are recorded separately. [Parity and catalog](PARITY_AND_CATALOG.md)
