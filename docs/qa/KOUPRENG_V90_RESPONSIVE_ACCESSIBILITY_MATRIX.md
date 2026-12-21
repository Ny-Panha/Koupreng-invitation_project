# Koupreng V9.0 responsive and accessibility matrix

**Date** 2026-12-13 to 2026-12-14, Cambodia time

The production-build Chromium sweep checked eight routes at 12 viewport sizes in Khmer Light and English Dark. Each language and theme pairing used the same API fixture set across the baseline and candidate. The separate local workflow run used actual Spring Boot and MySQL.

| Width × height | User Home, Event, Create, Studio, Activity | SILK OS Dashboard, Customers, Payments |
| --- | --- | --- |
| 320 × 700 | PASS | PASS |
| 360 × 800 | PASS | PASS |
| 375 × 812 | PASS | PASS |
| 390 × 844 | PASS | PASS |
| 414 × 896 | PASS | PASS |
| 430 × 932 | PASS | PASS |
| 768 × 1024 | PASS | PASS |
| 820 × 1180 | PASS | PASS |
| 1024 × 768 | PASS | PASS |
| 1280 × 800 | PASS | PASS |
| 1440 × 900 | PASS | PASS |
| 1920 × 1080 | PASS | PASS |

PASS in this table means the route rendered and the harness found no document horizontal overflow or User header collision. There were 192 candidate measurements. The baseline recorded four header-overlap cases at 1280 px in English Dark. The expanded harness compared the bounding boxes of individual User header controls with brand and navigation links.

Sixteen candidate axe scans at 320 px Khmer Light and 1440 px English Dark reported zero violations under the scoped WCAG 2.x A/AA rule tags. The baseline had label-in-name findings on Studio and three SILK OS screens. The final review aligned visible Khmer labels and accessible names. Keyboard checks exercised command palette focus, Escape, selection, Studio preview focus return and the Admin preferences dialog. A full screen-reader, touch hardware, browser zoom and WCAG conformance review remains NOT RUN.

[Baseline responsive data](evidence/v90/baseline-responsive.json) · [Candidate responsive data](evidence/v90/candidate-responsive.json) · [Harness](evidence/v90/measure-responsive.mjs)

## Representative captures

| Screen | Before | After |
| --- | --- | --- |
| Pocket Atelier Home, Khmer at 320 px | [Baseline](evidence/v90/baseline-home-320-km.jpg) | [Candidate](evidence/v90/candidate-home-320-km.jpg) |
| Invitation Studio, Khmer at 320 px | [Baseline](evidence/v90/baseline-studio-320-km.jpg) | [Candidate](evidence/v90/candidate-studio-320-km.jpg) |
| Activity and alerts, Khmer at 320 px | [Baseline](evidence/v90/baseline-activity-320-km.jpg) | [Candidate](evidence/v90/candidate-activity-320-km.jpg) |
| SILK OS Dashboard, Khmer at 320 px | [Baseline](evidence/v90/baseline-admin-320-km.jpg) | [Candidate](evidence/v90/candidate-admin-320-km.jpg) |
| SILK OS Dashboard, English Dark at 1440 px | [Baseline](evidence/v90/baseline-admin-1440-en.jpg) | [Candidate](evidence/v90/candidate-admin-1440-en.jpg) |

The captures use the shipped styles and renderer with fictional data. See the [evidence directory](evidence/v90/) for every route pair. Layout inspection covered header separation, toolbar density, text wrapping and the operational priority order.
