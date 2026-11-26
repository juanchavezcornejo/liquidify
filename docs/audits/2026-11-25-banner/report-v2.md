# Banner component audit

Global: **9.0/10 · Partial**

| Aspect | Score |
| --- | --- |
| API | 5.5/10 · Partial |
| Accessibility | 7.0/10 · Partial |
| Visuals | 7.0/10 |
| Apple fidelity | 10.0/10 · Partial |
| Behavior | 10.0/10 · Partial |
| Code quality | 10.0/10 · Partial |
| Conventions | 10.0/10 |
| Documentation | 10.0/10 · Partial |
| Localization | 10.0/10 |
| Performance | 10.0/10 · Partial |
| SSR | 10.0/10 · Partial |

Scores reflect verified checks only; Partial means applicable checks remain unverified.

## Findings

### Action-label contrast fails in the tested WebKit consumer

Accessibility · medium · confirmed defect · Blocking

Impact: Banner paints action labels with the status accent over a translucent accent fill. In the tested WebKit consumer, regular-success “View details” text at 14.84 px and weight 500 measures about 1.58:1 normally and 2.74:1 with app increased contrast, below the 4.5:1 requirement. Raw axe independently reports action-text failures, including 3.06:1 for increased-contrast “Try again.” All eight preference/theme modes were exercised; none of the 12 actual Theme/Increase Contrast UI routes resolves all sampled action-label contrast. Chromium/Firefox forced-color samples conform and are not classified as failed forced-color presentations.

Proposed fix: Use a contrast-safe action-label foreground distinct from the decorative status accent, or add foreground/fill tokens that reach 4.5:1 across supported light/dark glass backgrounds and increased-contrast modes. Keep severity in the glyph, rail and fill. Add packed browser regressions with unfiltered axe and composited-color sampling.

### Packed Banner subpath drops its component stylesheet

API · medium · confirmed defect

Impact: The source public entry imports Banner CSS, but fresh packed dist/entries/banner.js has no CSS import. A Vite consumer importing Banner plus token/glass layers gets display:block and padding:0px; the declared flex card anatomy/action layout is absent. Importing the full aggregate stylesheet restores display:flex and padding:16px.

Proposed fix: Preserve or restore the emitted relative Banner CSS side-effect import in the package build, and add a packed subpath consumer regression that verifies computed Banner styles without importing the aggregate React stylesheet.

### Long action labels overflow their pill at enlarged text sizes

Visuals · low · confirmed defect

Impact: At a 320 px viewport with 200% text sizing, “Réessayer le téléversement” renders in an approximately 187 px content wrapper centered over an 80 px action pill. Text extends about 53.5 px beyond both sides of the painted control. All three engines reproduce this in every tested light/dark preference mode. A native button at the same font and host width expands to contain its label. Overflowing descendant text remains clickable and the callback fires correctly.

Proposed fix: Constrain the shared pressable label slot to the available inline size and allow long labels to wrap inside the painted button, or responsively widen/reposition Banner actions. Add narrow-layout tests that inspect descendant bounds, not only Banner.scrollWidth.

### Align the motion specification with implemented visibility behavior

Documentation, Apple fidelity · low · recommendation

Impact: Banner spec promises reverse exit animation and an opacity cross-fade for reduced motion. Implementation returns null on close, only has entry keyframes under no-preference, and computes animation:none under reduced motion. Supported close callbacks/state are correct.

Proposed fix: In a separate implementation/documentation task, either document the current enter-only/immediate-dismiss behavior or implement the promised exit lifecycle, then add a focused motion regression.

### Document safe wrapping for unrestricted localized text

Localization, Visuals · low · recommendation

Impact: Default unbroken filenames widen an intrinsic grid like equivalent native text; long German words can overflow a 288 px Banner under 200% text sizing. Existing labelProps/messageProps.wrap=breakWord confines the title/message text in all 24 tested cases. This seam does not control action-label containment, which is recorded separately.

Proposed fix: Add a usage recipe for labelProps={{wrap:"breakWord"}} and messageProps={{wrap:"breakWord"}} when displaying unrestricted filenames, URLs or expanded localized strings; include narrow,200%-text and text-spacing examples.
