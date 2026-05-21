---
description: Create Storybook stories via implementer subagent
---

## `/create-examples <name>`

Invokes the **implementer** subagent to author Storybook stories.

### Preflight
- [ ] Component implementation exists and tests pass
- [ ] Storybook dev server available (`pnpm --filter playground dev`)

### Delegation
Write `<name>.stories.tsx` with 3+ stories: default, all-props-controlled, edge case.

### Post-condition
Stories render in Storybook. No type errors.
