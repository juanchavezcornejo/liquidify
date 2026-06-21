---
description: Capture the authentic demo-app reference (live sim + Swift source) via simulator-reference
---

## `/capture-reference <name>`

Plan-mode reference step — the simulator-driven replacement for the old
Figma/video reference. Produces the primary render + naming reference later steps
consume. The demo-app is **read-only** (ADR-0027).

### Preflight
- [ ] Simulator access verified: `node scripts/sim/smoke.mjs` (or `--no-build`) reports `ACCESS VERIFIED`.
- [ ] `~/Projects/demo-app` present and `<Name>Demo.swift` exists for the component.

### Delegation
Dispatch the **simulator-reference** subagent. It runs the 12-step protocol via
`scripts/sim/drive.mjs` (diagonal background, light **and** dark passes), reads
the demo-app Swift source for the naming surface, captures frames to
`refs/sim/<name>/`, and writes `tmp/refs/<name>/sim-brief.md`.

### Post-condition
`tmp/refs/<name>/sim-brief.md` exists (verbatim sections/examples, naming surface,
frame-cited render + motion notes, proposed `STORY_SECTION_VOCAB` sections, open
questions) and `refs/sim/<name>/{light,dark}/…png` frames exist (gitignored). No
source touched — demo-app or library. Hand the brief to the human to confirm
before `/plan-spec`.
