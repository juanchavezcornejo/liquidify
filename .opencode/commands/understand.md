---
description: Research a component's SwiftUI/HIG/ARIA behaviour via component-researcher
---

## `/understand <name>`

Plan-mode research step — builds the behaviour brief later steps consume.

### Preflight
- [ ] Reference bundle fetched: run `/fetch-components-documentation <name>` first if `tmp/refs/<name>.md` is missing.

### Delegation
Dispatch the **component-researcher** subagent. It reads the bundle, Apple HIG, the SwiftUI API (WebFetching `developer.apple.com/documentation/swiftui/<component>`), the WAI-ARIA pattern, and the locked ADRs (0005, 0017, 0019, 0020), then writes `tmp/refs/<name>/understand.md`.

### Post-condition
`tmp/refs/<name>/understand.md` exists with the SwiftUI surface, the **SwiftUI→React API map** (source for the spec's `### SwiftUI → React prop map`), token/material mapping, interaction + motion, accessibility contract, controlled/uncontrolled shape, and open questions. No source touched.
