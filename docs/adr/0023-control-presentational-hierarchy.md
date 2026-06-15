# ADR-0023 — Control vs presentational props hierarchy

- **Status:** Accepted
- **Date:** 2026-06-14
- **Relates to:** [LQ-710] · component era · ADR-0021 (shared props base), ADR-0016 (API surface), ADR-0018 (size scale), ADR-0006 / ADR-0007 (engine `material` / `perf`), ADR-0011 (provider surface), ADR-0019 (a11y colour-only)

## Context

ADR-0021 promoted Button's "by example" prop surface to a single shared base,
`LiquidComponentProps`, carrying seven axes — `className`, `ref`, `asChild`,
`size`, `tint`, `material`, `perf`. That flat base treated every component
alike, which is wrong on two axes that are not in fact universal:

- **`material` / `perf` are not a control's knobs.** A control's surface
  material is a fixed engine detail the *component* owns — Toggle's track is
  hard-wired `clear` via its `useGlass({ material: … })` call. Exposing
  `material` on the shared base let a consumer re-material a control the
  component intended to pin, contradicting the engine-resolution-is-the-
  component's-concern principle. The thing whose material a consumer
  legitimately chooses is a *presentational surface* — a card / panel /
  container whose job is to *be* glass (ADR-0011, ADR-0006/0007).
- **`size` is not universal either.** A switch has one geometry; Toggle and
  Slider have no size axis, while Button and Segmented do. A flat base implied
  every control could be sized, which the size checker (ADR-0018) cannot reason
  about from the base alone.

Toggle — the first component built on the model (LQ-710) — made both gaps
concrete: it needs `tint` and the common surface props, but neither a `material`
knob nor a `size` axis. A single flat base could not express "a control, not a
surface, with fixed geometry."

## Decision

**The shared base is split into a small hierarchy in
`packages/@liquidify/react/src/liquid-component-props.ts`, separating an
interactive *control* from a *presentational surface*, and isolating the
`material` / `size` axes onto the bases that actually own them.**

| Base | Extends | Adds | Permits |
| --- | --- | --- | --- |
| `LiquidBaseProps` | — | `className`, `ref`, `asChild`, `tint` | the universal, accent-restricted axes only |
| `ControlProps` | `LiquidBaseProps` | (nothing) | an interactive control — **no `material`, no `perf`, no `size`** |
| `SizedControlProps` | `ControlProps` | `size` | a control that additionally exposes the canonical `Size` scale |
| `PresentationalProps` | `LiquidBaseProps` | `material`, `perf` | the **only** base permitted to set the glass `material` / `perf` |

An interactive control's `<Name>Props` extends `ControlProps` (fixed geometry,
e.g. Toggle, Slider) or `SizedControlProps` (a size axis, e.g. Button,
Segmented), and adds only its own behavioural props (`checked`, `onClick`,
`value`, …). A presentational surface extends `PresentationalProps`, the one
place `material` / `perf` live. The split is purely compile-time `extends`;
there is no runtime wrapper.

Toggle is the first component on the model: it extends `ControlProps`, declares
no `material` / `perf` / `size`, re-declares `tint?: LiquidColor` (defaulted to
system green), and owns its fixed `clear` material via `useGlass(...)`.

## Consequences

- A control cannot be re-materialed by a consumer — the engine resolution chain
  is the component's own concern, fixed at author time, not a prop a caller can
  override. Only presentational surfaces expose `material` / `perf`, where
  choosing the material (`frosted · regular · clear`) is the legitimate use.
- `size` exists only where a control supports it — `SizedControlProps`
  (Button, Segmented) — and is absent on single-size controls (Toggle, Slider),
  so "is this sized?" is answerable from the base alone.
- The hierarchy refines ADR-0021's flat base; the four glass-surface props a
  consumer relies on still reach every component through `LiquidBaseProps`.

This is enforced by three pre-commit checkers (the canonical scope/rationale
lives in each checker's module docstring):

| Checker | Rule |
| --- | --- |
| `shared_props_base` | Every `<Name>Props` must expose the shared surface props by `extends`-ing the hierarchy (ADR-0021), resolved across one relative import hop. |
| `material_presentational_only` | A component whose `<Name>Props` extends a *control* base (`ControlProps` / `SizedControlProps`) and not `PresentationalProps` must declare no `material` / `perf` prop **and** render no `<Material>` provider element — its `useGlass({ material: … })` engine call is explicitly not flagged. |
| `size_sized_controls_only` | A component may declare a `size` prop only if its `<Name>Props` reaches `SizedControlProps` through its heritage; a plain `ControlProps` control with a bolted-on `size` is rejected. |

This ADR refines ADR-0021.

## Rejected alternatives

- **Keep the single flat `LiquidComponentProps` base (ADR-0021).** It cannot
  express "control, not surface" — a consumer could re-material a control, and
  no checker could tell a sized control from a fixed-geometry one by its base.
- **Mark `material` / `size` `never` on controls within one base.** Possible
  in the type system, but it makes the base read as a tangle of conditional
  omissions; four small named bases say the same thing and let a reader (and a
  tree-sitter checker) classify a component by which one it extends.
- **A runtime wrapper that strips a control's `material` prop.** Adds a render
  layer and hides the static prop types; the hierarchy is a pure compile-time
  `extends`, checkable without executing anything.
