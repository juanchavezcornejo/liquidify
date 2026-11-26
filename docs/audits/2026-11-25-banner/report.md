# Banner component audit

Global: **9.4/10 · Partial**

| Aspect | Score |
| --- | --- |
| API | 5.5/10 · Partial |
| Apple fidelity | 10.0/10 · Partial |
| Behavior | 10.0/10 · Partial |
| Code quality | 10.0/10 · Partial |
| Conventions | 10.0/10 |
| Documentation | 10.0/10 · Partial |
| Performance | 10.0/10 · Partial |
| SSR | 10.0/10 · Partial |
| Accessibility | Not verified |
| Localization | Not verified |
| Visuals | Not verified |

Scores reflect verified checks only; Partial means applicable checks remain unverified.

## Findings

### Packed Banner subpath drops its component stylesheet

API · medium · confirmed defect

Impact: The source public entry imports Banner CSS, but fresh packed dist/entries/banner.js has no CSS import. A Vite consumer importing Banner plus token/glass layers gets display:block and padding:0px; the declared flex card anatomy/action layout is absent. Importing the full aggregate stylesheet restores display:flex and padding:16px.

Proposed fix: Preserve or restore the emitted relative Banner CSS side-effect import in the package build, and add a packed subpath consumer regression that verifies computed Banner styles without importing the aggregate React stylesheet.

### Align the motion specification with implemented visibility behavior

Documentation, Apple fidelity · low · recommendation

Impact: Banner spec promises reverse exit animation and an opacity cross-fade for reduced motion. Implementation returns null on close, only has entry keyframes under no-preference, and computes animation:none under reduced motion. Supported close callbacks/state are correct.

Proposed fix: In a separate implementation/documentation task, either document the current enter-only/immediate-dismiss behavior or implement the promised exit lifecycle, then add a focused motion regression.
