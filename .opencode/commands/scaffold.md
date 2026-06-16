---
description: Scaffold a 5-file component folder from the Toggle exemplar
---

## `/scaffold <name>`

Create `packages/@liquidify/react/src/components/<name>/` by mirroring the
**Toggle** exemplar — NOT legacy Button, which predates ControlProps,
LiquidColor, the `--lq-<comp>-pad` token, glass-on-thumb-only, and the
no-in-story-provider convention (retro F-9). Load the
`component-agent-preamble` skill first; its invariants govern every file.

### Preflight
- [ ] `<name>` not already under `components/`
- [ ] Spec reviewed/approved (pipeline step 4)
- [ ] Known: is `<name>` sizable (→ `SizedControlProps`) or not (→ `ControlProps`)?

### The 5 files (copy Toggle's shape, swap in `<name>`)
`spec.md` (+ `## API mapping` SwiftUI→React table), `spec.lock`,
`<name>.tsx`, `<name>.test.tsx` (lands with/before the tsx — `tdd_ordering`),
`<name>.stories.tsx` (no in-story `<Theme>`), `<name>.e2e.spec.ts`.

### Mirror from Toggle
- Props `extends ControlProps` / `SizedControlProps`; `tint?: LiquidColor` on
  tintable controls (no `Omit<…,'tint'>`); no `material`/`perf`/`size` knobs.
- `<GlassPrimitive material="clear">` on the moving element only, never the track.
- One `--lq-<name>-pad` token feeds both axes (`padding_symmetry`); all lengths
  are `var(--lq-*)` rem tokens — no raw units.

### Post-condition
Stub passes `shared_props_base`, `restricted_colors`,
`size_sized_controls_only`, `padding_symmetry`, `no_story_styling`,
`component_files`; `pnpm -w typecheck` green. (Behavioural gates go green in
`/create-component`.)
