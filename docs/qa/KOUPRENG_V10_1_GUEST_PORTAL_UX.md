# Koupreng V10.1 guest portal UX

The Event Welcome page keeps the existing welcome and guest token routes. The welcome service reads the invitation's template identity and the companion applies its colour and frame. The first screen prioritizes the couple, date, venue and name search. The matched state adds the guest's name, saved table, seat and directions. The existing verified search modes and backend candidate limits remain in force.

Programme has two visible day controls and a timeline using the same template palette. Ceremony descriptions, venue notes and image fields are optional. The interface shows current status only when an event-time window is available. Menu has two day controls and bilingual Food and Drinks groups. The gift view uses the owner's uploaded QR or an unconfigured state. Wishes keep the existing moderation workflow. The approved photo gallery supports albums, lazy images, keyboard operation and the shared lightbox with touch gestures. The demo Memories panel has no sample photos.

The separate Event Dashboard signage uses the same welcome URL already issued by the backend. The QR has a white quiet zone and a black vector. The browser can print the Khmer and English sign, or download the existing PNG and SVG formats. Physical entrance signage and programme stock should use this dashboard experience.

## Evidence

- Desktop Chromium swept 320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440 and 1920 CSS pixels. The seated portal showed zero horizontal document overflow.
- The six English portal panels passed axe with colour contrast enabled after fixing seat status, floor-plan legend and day selector colours. Khmer lookup, English switching, focus movement, the Day 2 programme and menu, and the empty Memories panel ran in the browser.
- Before and after inspection found a lingering chat overlay covering guest actions on the demo and personalized routes. The support widget now excludes those routes.
- Local screenshots and machine-readable checks are under `output/playwright/v101/`. The source of the baseline comparison was the local V10 Chromium evidence.
- Real MySQL demonstrated schema migration, token rotation, verified searches, approved gallery access, album and order edits, moderation and upload behavior.
- Physical scan, actual guest traffic, assistive-technology walkthrough and field performance are NOT RUN. The requested widths represent browser viewports.

Accessibility reference. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Local agenda performance sample

Chromium opened each of the 11 template guest programmes in a fresh browser context at 390 px with reduced motion. All 11 resolved to distinct registered themes. The largest observed LCP was 556 ms and the maximum observed CLS was 0 in these unthrottled localhost samples. This was one pass per template and has an early sample window. It represents a local smoke check. Metric details and 11 agenda captures are in `output/playwright/v101/`.
