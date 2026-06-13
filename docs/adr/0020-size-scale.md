# ADR-0020 — Canonical size scale

- **Status:** Accepted
- **Date:** 2026-06-13
- **Relates to:** [LQ-702] · component era · ADR-0003 (tokens), ADR-0018

## Context

Button shipped with `sm`/`md`/`lg`. As more sized controls arrive, ad-hoc scales
(`small`/`medium`, `s`/`m`/`l`, `compact`/`comfortable`) would proliferate and
break cross-component consistency — a `size="small"` on one control and
`size="sm"` on another is exactly the incoherence the library exists to avoid.
Apple's controls cluster around a small, named set of sizes; we adopt a single
fixed vocabulary for the whole catalog.

## Decision

**The size scale is the fixed vocabulary `mini · small · regular · large ·
xlarge`.**

- Exposed as `SIZE_SCALE` (a `const` tuple) and the `Size` type from
  `@liquidify/react` (`src/sizing.ts`).
- A component implements **only the subset it needs** and narrows the type, e.g.
  `export type ToggleSize = Extract<Size, "small" | "regular">`. Not every
  component offers sizes.
- The default size, when offered, is `regular`.
- No component invents size names outside this set.

Enforced by `component_sizes` (pre-commit, tree-sitter): any `*Size` type-alias
union or inline `size` prop union whose members stray outside `SIZE_SCALE` is an
error. Button's legacy `sm`/`md`/`lg` migrates to `small`/`regular`/`large`
under LQ-521.

## Consequences

- One vocabulary across the catalog; `size="regular"` means the same everywhere.
- Subsetting via `Extract<Size, …>` keeps each component's surface honest while
  drawing from the shared scale — the checker sees the narrowed union and passes.

## Rejected alternatives

- **Numeric scale (`1`–`5`).** Compact but opaque; `size={3}` carries no meaning
  and resists subsetting.
- **Per-component freedom.** Maximally flexible, but reintroduces the
  `sm`-vs-`small` incoherence and defeats a shared `Size` type.
