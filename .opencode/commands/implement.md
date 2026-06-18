---
description: Build the component to green via TDD, then /loop visual parity vs the simulator
---

## `/implement <name>`

Runs spec → tests → implementation → stories → e2e until green, then a `/loop`
visual-parity pass against the authentic demo-app render. Respects `tdd_ordering`
+ `mutation_probe`.

### Preflight
- [ ] `spec.md` locked; `tmp/refs/<name>/sim-brief.md` + `refs/sim/<name>/` frames present.

### Loop
1. `/scaffold <name>` — the 5-file folder (from the Toggle exemplar).
2. **test-author** → `<name>.test.tsx`: a test per §States row + interactions + the ARIA contract; mutation probe → tests fail first.
3. **implementer** → `<name>.tsx`: glass via `useGlass`, tokens-only (ADR-0003/0025), controlled/uncontrolled (ADR-0015), semantic root + named `{<Name>, <Name>Props}`, `SIZE_SCALE` subset. Remove probe; iterate to green.
4. **create-examples** → `<name>.stories.tsx`: `Controls|Presentational/<Name>` title + `StorySection`s mapped from `sim-brief.md` (vocab-bound, ADR-0016/0020).
5. **test-author** → `<name>.e2e.spec.ts` (viewport matrix).
6. **`/loop` the parity pass:** render the story (`pnpm component:shots <name>` or Playwright) → screenshot → **visual-reviewer** grades vs `refs/sim/<name>/` frames (cross-engine perceptual parity, ADR-0027) → apply token-level fixes → repeat until parity (≥9, no major issue).

### Post-condition
Unit + e2e green, typecheck clean, coverage floors met, no probe remnants, visual
parity reached vs the authentic render — then hand to the human. (The committed
Playwright baselines remain the separate regression gate.)
