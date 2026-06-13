---
description: Author the locked component spec via the spec-writer subagent
---

## `/plan-spec <name>`

The official plan — produces the 11-section `spec.md` the pipeline builds against.

### Preflight
- [ ] `tmp/refs/<name>/understand.md` exists (`/understand`).
- [ ] `tmp/refs/<name>/behavior.md` exists (`/view-video`).

### Delegation
Dispatch the **spec-writer** subagent. It reads both briefs, the doc bundle, and the locked ADRs, then writes `packages/@liquidify/react/src/components/<name>/spec.md` with exactly 11 H2 sections (`spec_validate`), a `controlled: yes/no` marker in §Interaction (ADR-0017), the `SIZE_SCALE` subset in §Sizes (ADR-0020), and the user-confirmed StorySection list in §Anatomy.

### Post-condition
`spec_validate` green. On human sign-off, lock with `python3 scripts/spec_lock.py <name>`.
