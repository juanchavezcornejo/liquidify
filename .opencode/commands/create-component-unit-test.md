---
description: Author unit tests via test-author subagent
---

## `/create-component-unit-test <name>`

Invokes the **test-author** subagent to author Vitest unit tests.

### Preflight
- [ ] `spec.md` exists and is locked
- [ ] Mutation probe insert is the first commit

### Delegation
Write `<name>.test.tsx` per the spec's state matrix (§§3–7). First commit inserts a mutation probe (one wrong default value → test fails). Follow-up commit removes probe.

### Post-condition
Tests exist and fail with the mutation probe in place (proves falsifiability).
