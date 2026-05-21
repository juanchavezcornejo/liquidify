---
description: Author a component spec via the spec-writer subagent
---

## `/spec <name>`

Invokes the **spec-writer** subagent to author an 11-section `spec.md` for the named component.

### Preflight
- [ ] Reference bundle exists at `tmp/refs/<name>.md` (run `/fetch-components-documentation` first if not)
- [ ] Prior specs reviewed: `packages/@liquidify/react/src/components/` — match conventions

### Delegation
Read the reference bundle and the three locked ADRs, then author `packages/@liquidify/react/src/components/<name>/spec.md` following the spec-writer subagent prompt.

### Post-condition
`spec.md` exists with 11 sections. Run `spec_validate.py` before presenting for human sign-off.
