---
description: Implement component via implementer subagent
---

## `/create-component <name>`

Invokes the **implementer** subagent to implement the component and pass all tests.

### Preflight
- [ ] `spec.md` locked
- [ ] Unit tests exist and fail with mutation probe (prove falsifiability)
- [ ] Mutation probe removed before implementation starts

### Delegation
Implement `<name>.tsx` following the spec. Iterate: typecheck → test → fix → green.

### Post-condition
All tests green. `pnpm -w typecheck` passes. No mutation probe remnants.
