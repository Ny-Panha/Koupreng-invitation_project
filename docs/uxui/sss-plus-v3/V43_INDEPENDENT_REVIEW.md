# V4.3 independent review and corrections

The original Oil UI protocol dispatched separate isolated reviewers. These are
agent reviews with evidence, not an owner's visual acceptance or user study.

## Visual review

Reviewer: `/root/visual_review`, isolated context. Original
`oil-ui/references/reviewer-manual.md`, new interface/redesign mode. Nine actual
Chromium screenshots inspected; no application source or implementation history.
Judgment: **8/10 before the corrections below**, no screenshot-proven blocker.

| Finding | Correction and verification |
|---|---|
| Mobile template filters consumed about 450px before the first design's identity/selection. | Mobile filters now disclose on demand; horizontal result rows put the authentic preview, title, Free/Premium state, Preview and Select together. Singular “1 design” corrected. New EN/KM light/dark captures show the first selection in the viewport. |
| Mobile financial results appeared after more than 1,000px of duplicate scope/header controls. | Mobile report identity/metadata compacted; filters disclose; reporting scope appears once; cash surplus/deficit leads each currency summary. Print retains its complete document context. |
| Repeated Studio focus explanations competed with the task. | Removed the repeated explanatory box; preview layout action now says Hide preview / Show preview. Contextual section actions and server-confirmed persistence remain distinct. |

Preserved strengths: clear wizard Next action, identifiable selected celebration,
authentic invitation preview, emerald/champagne identity and currency-specific
budget hierarchy. No post-correction score is invented. The review was static;
it did not certify animation, contrast, keyboard behavior or functionality.

## Independent UX walkthrough

Reviewer: `/root/ux_walkthrough`, isolated context. Original
`oil-ui/references/ux-reviewer.md`. Chromium 390×844, reduced motion, synthetic
signed-in HTTP fixtures. No application source or design documentation inspected.
The reviewer independently inferred a host workspace and chose event creation.

Observed journey: My Events → Create Event → Wedding → details and photo →
schedule/venue → Event Essential → review → create → invitation editing. Missing
photo validation was observed beside the upload; the journey completed with one
synthetic event and cover upload. No real event, publication, message or payment.

| Finding | Correction |
|---|---|
| Open invitation Studio changed the URL but appeared to do nothing in the generic editor. | Generic invitation route now identifies itself as Invitation Studio and offers Edit invitation content, which opens the actual content step. Event settings keeps its real navigation link. |
| Creation appeared to restart another details flow without confirmation. | Acknowledged creation shows a success message/private-draft status and opens the content step using route state, preserving the existing API and URL. |

Original reviewer evidence: `output/modernization-v43/independent-ux/01–12` on the
working machine. The shipped gallery contains the corrected application states;
the reproducible five-step browser test verifies the corrected handoff.

## Other measured corrections

| Before | After | Why |
|---|---|---|
| Desktop wizard footer overlapped its contextual summary. | Footer follows the form-column width. | Preserve summary and primary-action visibility. |
| Mobile contextual editor inherited a 16px modal gutter. | Full-width/full-height contextual mobile editing. | Give editing its own screen. |
| Save clipped at a 360×225 zoom-equivalent viewport. | Compact short-window header/footer, scrollable body. | Keep Save and Cancel reachable at high zoom. |
| Ordinary summary started with h3 after h1. | h2 section heading. | Correct heading hierarchy found by default Axe checks. |
| Recovery compared regenerated editor defaults. | Compare persisted server authority and media; canonical property ordering. | Restore only a matching base; otherwise retain downloadable recovery. |

Historical regression specs were updated to the existing popup forms, canonical
category selection and explicit gift-record ordering. Their server-identity,
currency, retry and edit assertions remain. They are not evidence of a live
provider integration.
