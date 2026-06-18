---
description: Synthesize the behaviour brief from the demo-app reference via component-researcher
---

## `/understand <name>`

Plan-mode research step — turns the captured authentic reference into the
behaviour brief later steps consume.

### Preflight
- [ ] `/capture-reference <name>` has run: `tmp/refs/<name>/sim-brief.md` + `refs/sim/<name>/` frames exist.
- [ ] (Optional) `/fetch-components-documentation <name>` → `tmp/refs/<name>.md` for prop/colour/a11y names.

### Delegation
Dispatch the **component-researcher** subagent. Its **primary render truth** is the
live Apple render in `refs/sim/<name>/` + the demo-app Swift source; it folds in
the sim-brief, the doc-fetcher bundle (prop/colour/a11y names), any already-extracted
Figma tokens (`tmp/refs/<name>-figma.json`), and the locked ADRs (0005 HIG = design
intent, 0015 controlled, 0019 a11y, 0018 sizes, 0027 sim is the primary render
reference). It writes `tmp/refs/<name>/understand.md`.

### Post-condition
`tmp/refs/<name>/understand.md` exists with the SwiftUI surface, the **SwiftUI→React
API map**, token/material mapping, interaction + motion (frame-cited to
`refs/sim/<name>/`), the accessibility contract, the controlled/uncontrolled shape,
and open questions. No source touched — demo-app or library.
