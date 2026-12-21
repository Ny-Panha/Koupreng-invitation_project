# Koupreng homepage Dark Mode acceptance

The `46091375` build rendered a charcoal header, emerald upper hero, and almost black lower hero. See the [production baseline](evidence/ui-upgrade/home-before-dark.jpg).

`MarketingShell` identifies the homepage through React Router. Dark home maps the existing `--kp-*` roles to forest charcoal (`#101b17`), an elevated surface (`#182620`), and a control and dialog surface (`#263a30`). The navbar base and hero share the canvas. Wide radial illumination sits behind the existing composition. The market grid, pillars, feature examples, pricing, final CTA, footer, and support panel reuse the scoped tones. The installed Khmer and English fonts, authored invitation samples, and shipped artwork carry the visual identity.

The phone preview keeps its renderer and artwork. The Silk Heritage anatomy sample uses its own paper and ink in both themes. The ambient layer preserves an opacity and transform treatment with the existing reduced-motion fallback.

- [Desktop Dark](evidence/ui-upgrade/home-after-dark-1440.jpg)
- [Mobile Dark](evidence/ui-upgrade/home-after-dark-390.jpg)
- [Mobile Light](evidence/ui-upgrade/home-after-light-390.jpg)
- [Dark conversion and footer](evidence/ui-upgrade/home-after-dark-conversion-1440.jpg)

`ui-upgrade.spec.js` checks the shared computed canvas color, template identity and paper surface through a theme change, refresh persistence, header and hero Axe, and reflow from 320 to 1920 px. See [combined acceptance](KOUPRENG_DARK_MODE_SKELETON_ACCEPTANCE.md) for recorded results and limits.
