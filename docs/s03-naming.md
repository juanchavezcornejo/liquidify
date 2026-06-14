§03 
## Naming & identity.
How `@liquidify/react` is named, scoped, licensed, and owned — and an explicit statement of what the library is _not_. The `@liquidify` scope and the trademark-risk posture are the project's settled identity baseline. 
### Name, scope, license, ownership 
| Field | Value |
| --- | --- |
| Package name | @liquidify/react (consumer surface) |
| Engine package | @liquidify/glass (peer dep) |
| Tokens package | @liquidify/tokens (peer dep) |
| npm scope | @liquidify — owned. Placeholder publishes already reserve react, glass, tokens, playground, docs. |
| License intent | MIT — assume unless an ADR changes it (the amendment protocol, §22) |
| Repo visibility | Private until launch (mitigates R3, §18) |
| Authoring model | Solo developer + Claude Code agent (today) → multi-contributor with the workflows in §16 (target) |
| Trademark posture | Marketing copy says "inspired by Apple's design language." The package name does not contain the phrase "Liquid Glass." See R6. |

### What this is _not_
  * **Not a Vue/Svelte/Web-Components library.** Out of scope for v0.1 (§20). The `@liquidify/glass` engine is intentionally framework-agnostic in its CSS/SVG surfaces so future adapters do not require an architectural rewrite — but they are not v0.1.
  * **Not a generic theming kit.** One platform variant — iOS; the iPadOS / macOS token sources are archived, not rendered (ADR-0014). Custom themes beyond this are out of scope.
  * **Not a Canvas-rendered UI.** The DOM stays real HTML. Accessibility, focus management, form participation, and SSR depend on it. The engine is CSS + SVG only — it never captures or rasterizes the backdrop, and there is no WebGL layer (§04 · ADR-0009).
  * **Not WCAG-certified.** Best-effort accessibility, with documented gaps per component. Certification is not a v0.1 commitment; it is a future workstream.
  * **Not pixel-perfect to SwiftUI.** Different rendering pipelines make exact pixel parity impossible. The bar is "indistinguishable to a casual Apple user in side-by-side screenshots" — operationalised by Playwright pixel-diff thresholds in §12.
