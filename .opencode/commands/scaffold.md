---
description: Scaffold a 5-file component folder
---

## `/scaffold <name>`

Creates the 5-file component folder structure for a new component.

### Preflight
- [ ] Component name does not already exist in `packages/@liquidify/react/src/components/`
- [ ] Spec has been reviewed and approved (pipeline step 4)

### Delegation
Create `packages/@liquidify/react/src/components/<name>/` with five empty/template files:
- `spec.md` — 11-section spec template
- `<name>.tsx` — component skeleton
- `<name>.test.tsx` — Vitest test skeleton with mutation probe placeholder
- `<name>.stories.tsx` — Storybook stories skeleton
- `<name>.e2e.spec.ts` — Playwright e2e skeleton

### Post-condition
Component folder exists with 5 files. `pnpm -w typecheck` still passes.
