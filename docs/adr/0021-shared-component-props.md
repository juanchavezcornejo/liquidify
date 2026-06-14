# ADR-0021 — Shared component props base

- **Status:** Accepted
- **Date:** 2026-06-14
- **Relates to:** [LQ-700] · component era · ADR-0016 (API surface), ADR-0018 (size scale), ADR-0004 (`className` overrides), ADR-0006 / ADR-0007 (engine `material` / `perf`)

## Context

ADR-0016 locked the *shape* every component presents — named `<Name>` /
`<Name>Props` exports, a forwarded ref, the `data-*` namespace split. Button
then established a set of common *props* by example: `className`, `asChild`, a
`ref`, `size`, `tint`, `material`, and `perf`. "By example" does not scale: with
many controls incoming, each one could drift its own near-copy of those axes,
and a consumer would have to read per-component docs to learn whether a given
control can be scoped, tinted, or reached. The common axes need to be a single,
named, reusable type — not a convention re-typed per file.

A particular axis deserves its own note. `tint` is the **system-accent colour**
— the web analogue of SwiftUI's `.tint(_:)` modifier — drawn from the
`LIQUID_TINTS` palette (`accent · blue · green · …`). It is **orthogonal to a
component's `variant`**: a primary, tinted, or plain control can each carry any
accent. The reference recordings confirm the tint axis is present on *every*
control, distinct from variant — `variant` chooses the surface treatment, `tint`
recolours the accent the control draws (focus ring, tinted fill, selection). It
therefore belongs on the shared base, not on individual components.

## Decision

**Every component's props extend a single shared base, `LiquidComponentProps`,**
defined in `packages/@liquidify/react/src/liquid-component-props.ts`. A control
declares only its own behavioural props (`onClick`, `loading`, `value`, …) and
its `children` shape, and inherits the common axes by `extends`-ing the base.

The base carries seven axes, all optional (a bare control renders with library
defaults and inherits the enclosing provider scopes):

| Field       | Axis                                                              |
| ----------- | ---------------------------------------------------------------- |
| `className` | Per-instance override seam — merge classes, override any `--lq-*` custom property (ADR-0004). No raw inline style. |
| `ref`       | Forwarded ref to the rendered element (native root, or the merged child under `asChild`). |
| `asChild`   | Radix-style Slot composition (D4, §06) — merge the glass surface onto a single element child. |
| `size`      | A value from the canonical `SIZE_SCALE` (ADR-0018); a component narrows to its subset, default `regular`. |
| `tint`      | The system-accent colour from `LIQUID_TINTS` — the SwiftUI `.tint(_:)` analogue, orthogonal to `variant`. |
| `material`  | Glass clarity (`frosted · regular · clear`) forwarded to the engine resolution chain (ADR-0006/0007). |
| `perf`      | Glass perf budget forwarded to the engine as `data-glass-perf` (ADR-0006/0007). |

A component narrows any axis to the subset it supports (e.g. `size` to
`small · regular · large`, `tint` to a chosen palette) while still drawing from
the shared type.

Enforced by the `shared_props_base` checker (pre-commit, tree-sitter): every
`<Name>Props` must expose the shared surface props — directly, via a base
declared in the same file, or (the canonical path) by `extends`-ing the imported
`LiquidComponentProps`. Heritage is resolved across one relative import hop.

## Consequences

- A consumer can scope, override, tint, compose, and reach the element on *every*
  control without consulting per-component docs — the surface is uniform.
- A new component declares only its behaviour; the common axes come for free and
  stay consistent across the catalog by construction.
- The base is the single place to add or document a future cross-component axis,
  rather than seven near-duplicate prop declarations.

## Rejected alternatives

- **Re-declare the axes per component (Button's "by example").** Invites drift —
  a missed `tint` here, a differently-typed `perf` there — and forces per-control
  docs for what should be uniform.
- **A runtime higher-order wrapper that injects the props.** Adds a render layer
  and obscures the static prop types; the base is a pure compile-time `extends`,
  checkable without executing anything.
