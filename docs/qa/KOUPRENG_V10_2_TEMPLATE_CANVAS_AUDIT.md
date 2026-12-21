# Koupreng V10.2 template canvas audit

## Baseline and inventory

The checkout started on `main` at `f4a801c029aee1e254d18b359d8ba89388242405`. The local V10.1 follow-up was preserved in `e5d3ad54` on `codex/v102-template-canvas`. The public catalog was read from the local backend and reconciled with the renderer registry and the built-in marketing fallback. Catalog categories such as `FLORAL` and `LUXURY` describe styling, so the wedding scope was checked by template identity as well as category.

| Source | Wedding invitations covered |
| --- | --- |
| Active local catalog | Creative Pink Palace Editorial, Khmer Celestial, Creative Royal Botanical Heritage, Royal Garden Cinematic, Silk Heritage, Khmer Floral Gold, Koupreng Demo Wedding |
| Additional native fallback routes | The Digital Yes Wedding, Emerald Canva Luxe, WithJoy Modern Portal, Bliss Editorial, Khmer Golden Canva Inspired Wedding |

`royal-khmer-wedding` and `cover-khmer-golden-wedding` were legacy aliases without an active catalog record and share renderers with templates in the matrix. Golden Residence and Engagement Elegance are separate event categories. The 12-template union exposed the active Koupreng Demo Wedding route that the previous 11-template matrix omitted.

The V10.2 attachment contained the brief. The earlier annotated Botanical captures identified the disconnected ending, and the current browser reproduced that visible break and the Gift-to-Wishes spacing on `/templates/creative-botanical-heritage`. Screenshots and raw geometry are under `output/playwright/v102/before`.

## Confirmed defects

| Surface | Browser and source evidence |
| --- | --- |
| Royal Botanical Heritage | The woven side frame and damask belonged to a 900 px sticky child of the authored `garden-paper` group in the 390 × 900 run. The relocated Gift, Wishes and Closing render after that group. The container held the closing structurally, while the painted layer ended earlier. The Gift card ended 52 px before the Wishes section, with additional heading spacing before the first card. |
| Pink Palace Editorial | The architectural facade and pink substrate both used viewport-height sticky layers. The facade movement was intentional. The underlying pink paper had no document-height layer of its own. The Gift card to Wishes gap measured 70 px in the mobile baseline. |
| Royal Garden Cinematic | The enhanced information scene used a viewport-height frame and an absolutely positioned `overflow: auto` reading pane. Navigation targeted that pane. In the hosted browser, the last section could be reached only by scrolling the nested pane. |
| Khmer Golden Canva Inspired Wedding | Fixed artwork ratios also constrained live copy, including absolute-height details and agenda panels, a nested scrolling story, and a fixed minimum height for the RSVP artwork. Long copy could outgrow its panel without moving the following section. |
| Silk Heritage and Khmer Floral Gold | Section padding and Gift card margins accumulated before Wishes. Silk measured 72 px at 390 px and 120 px at 1440 px. The updated card-focused geometry checks exposed a 108 px Khmer Floral Gold gap and a negative margin that stacked the countdown over the photo. |
| Koupreng Demo Wedding | The active shared renderer used the legacy `TemplateFooter` and had no shared Wishes section in its ending. The canvas remains deliberately locked during the separate opening steps and grows when the reading view opens. |
| Published content | Browser fixtures showed a missing native Wishes/approved Memories context and a missing creative Gift QR when the host supplied a structured KHQR field. The native draft projection omitted the public invitation identity and the creative projection returned before normalizing its Gift accounts. |
