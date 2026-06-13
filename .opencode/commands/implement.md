---
description: Build the component to green via the TDD loop + Playwright visual check
---

## `/implement <name>`

Runs spec → tests → implementation → stories → e2e until green, then a Playwright visual pass. Respects `tdd_ordering` + `mutation_probe`.

### Preflight
- [ ] `spec.md` locked; `tmp/refs/<name>/behavior.md` present.

### Loop
1. `/scaffold <name>` — the 5-file folder.
2. **test-author** → `<name>.test.tsx`: a test per §States row + interactions + the ARIA contract; mutation probe → tests fail first.
3. **implementer** → `<name>.tsx`: glass via `useGlass`, tokens-only, controlled/uncontrolled (ADR-0017), semantic root + named `{<Name>, <Name>Props}` (ADR-0018), `SIZE_SCALE` subset (ADR-0020). Remove probe; iterate to green.
4. **create-examples** → `<name>.stories.tsx`: `Controls|Presentational/<Name>` title + `StorySection`s from `behavior.md`.
5. **test-author** → `<name>.e2e.spec.ts` (viewport matrix).
6. Boot Storybook; drive the story iframe with Playwright; screenshot; **visual-reviewer** critiques vs `behavior.md` frames; iterate.

### Post-condition
Unit + e2e green, typecheck clean, coverage floors met, no probe remnants — then hand to the human.
