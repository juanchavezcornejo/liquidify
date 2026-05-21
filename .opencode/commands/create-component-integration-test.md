---
description: Author e2e tests via test-author subagent
---

## `/create-component-integration-test <name>`

Invokes the **test-author** subagent to author Playwright e2e and visual tests.

### Preflight
- [ ] Component implementation exists
- [ ] Playwright is installed

### Delegation
Write `<name>.e2e.spec.ts` and `<name>.visual.test.ts` per the spec's platform × viewport matrix.

### Post-condition
E2e tests and visual snapshots exist. Visual tests capture all spec-declared viewport × platform cells.
