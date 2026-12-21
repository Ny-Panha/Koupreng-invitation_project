# Invitation Studio V3.0 before and after

Chromium captured the actual Studio and Khmer Celestial renderer on the same fixture event. The baseline is `f6b58604`. Both builds use the repository assets and mocked API responses. Reduced motion was enabled.

The wide tablet shows the section picker above the editor and preview. The phone keeps editing full width and opens the live invitation in its own sheet. Open either image for the full-size capture.

| Dark phone preview before | Dark phone preview after |
| --- | --- |
| [<img src="before/km-dark-preview-390.webp" width="270" alt="Khmer invitation with the original light preview tray">](before/km-dark-preview-390.webp) | [<img src="after/km-dark-preview-390.webp" width="270" alt="Khmer invitation with the dark preview tray">](after/km-dark-preview-390.webp) |

| Viewport | Studio language | Theme | Before | After |
| --- | --- | --- | --- | --- |
| Desktop, 1440px | English | Light | [Before](before/en-light-1440.webp) | [After](after/en-light-1440.webp) |
| Desktop, 1440px | English | Dark | [Before](before/en-dark-1440.webp) | [After](after/en-dark-1440.webp) |
| Desktop, 1440px | Khmer | Light | [Before](before/km-light-1440.webp) | [After](after/km-light-1440.webp) |
| Desktop, 1440px | Khmer | Dark | [Before](before/km-dark-1440.webp) | [After](after/km-dark-1440.webp) |
| Wide tablet, 1024px | English | Light | [Before](before/en-light-1024.webp) | [After](after/en-light-1024.webp) |
| Wide tablet, 1024px | English | Dark | [Before](before/en-dark-1024.webp) | [After](after/en-dark-1024.webp) |
| Wide tablet, 1024px | Khmer | Light | [Before](before/km-light-1024.webp) | [After](after/km-light-1024.webp) |
| Wide tablet, 1024px | Khmer | Dark | [Before](before/km-dark-1024.webp) | [After](after/km-dark-1024.webp) |
| Tablet, 900px | English | Light | [Before](before/en-light-900.webp) | [After](after/en-light-900.webp) |
| Tablet, 900px | English | Dark | [Before](before/en-dark-900.webp) | [After](after/en-dark-900.webp) |
| Tablet, 900px | Khmer | Light | [Before](before/km-light-900.webp) | [After](after/km-light-900.webp) |
| Tablet, 900px | Khmer | Dark | [Before](before/km-dark-900.webp) | [After](after/km-dark-900.webp) |
| Phone, 390px | English | Light | [Before](before/en-light-390.webp) | [After](after/en-light-390.webp) |
| Phone, 390px | English | Dark | [Before](before/en-dark-390.webp) | [After](after/en-dark-390.webp) |
| Phone, 390px | Khmer | Light | [Before](before/km-light-390.webp) | [After](after/km-light-390.webp) |
| Phone, 390px | Khmer | Dark | [Before](before/km-dark-390.webp) | [After](after/km-dark-390.webp) |
| Phone preview, 390px | English | Dark | [Before](before/en-dark-preview-390.webp) | [After](after/en-dark-preview-390.webp) |
| Phone preview, 390px | Khmer | Dark | [Before](before/km-dark-preview-390.webp) | [After](after/km-dark-preview-390.webp) |

## Verification

- The Frontend User Vitest suite passed 2,080 tests, including the Studio profile cases for every registered alias and both shared renderers. Ran `npx vitest run --maxWorkers=2`.
- Frontend User lint and the production build passed. Ran `npm run lint -- --ignore-pattern 'dist-telegram/**'` and `npm run build -- --outDir ../../output/studio-v3/after-dist`. The unfiltered lint command includes pre-existing generated Telegram assets. Frontend User has no separate type-check command.
- Twenty-one targeted Chromium scenarios passed across the Studio, program editor, and media suites. They cover resize and keyboard controls, nine viewport widths in both languages, mobile focus return, real iframe synchronization, saved gallery visibility, template switching, autosave, undo, draft recovery, scheduling, scoped axe checks, and media framing and reorder controls.
- Two legacy browser assertions failed on the baseline and updated builds. The event-card cover test could not find its expected image. The Royal Garden test completed the Studio upload and replacement steps before failing to find the restored default artwork on the published invitation.
- The protected-scope Git check passed for template sources, Admin, backend and migrations, payment code, and Telegram.

The visual review used Koupreng Premium UX, Anthropic Frontend Design, and Emil's design-engineering guidance. The reference video and screenshots described in the brief were unavailable. The existing Studio supplied the visual comparison, so the work did not require a public reference study, brand exploration, motion drawings, or a demo recreation. The browser results cover emulated viewports.
