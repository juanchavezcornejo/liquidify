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

## Amendment (2026-06-16) — `tint` off the universal base (D3 / F-11)

The original split left `tint` on `LiquidBaseProps`, so it was inherited by
**every** component — including a control that is never tinted. Segmented's
indicator is always neutral glass (no accent to recolour), so it had to write
`extends Omit<SizedControlProps, "tint">` AND carry a tree-sitter unwrap patch
so the heritage checkers still recognised the base through the `Omit`. A smell:
the type said `tint` is universal when it is not.

`tint` moves off `LiquidBaseProps` onto the bases that actually own it:

| Base | Extends | Adds |
| --- | --- | --- |
| `LiquidBaseProps` | — | `className`, `ref`, `asChild` (the truly universal axes) |
| `ControlProps` | `LiquidBaseProps` | (nothing) — a **tint-free** control |
| `TintableControlProps` | `ControlProps` | `tint` — a control that adopts the system accent |
| `SizedControlProps` | `ControlProps` | `size` — a **tint-free** sized control |
| `PresentationalProps` | `LiquidBaseProps` | `material`, `perf`, `tint` — a glass surface that may be tinted |

So: Toggle / Slider `extends TintableControlProps`; Segmented `extends
SizedControlProps` (tint-free by construction — the `Omit` is retired);
a tintable+sized control `extends SizedControlProps, TintableControlProps`;
Glyph-only `<Icon>` declares its own narrower contract, described in the
amendment below. `material_presentational_only` and `size_sized_controls_only`
are unaffected (they classify via resolved
ancestry, which still reaches `ControlProps` / `SizedControlProps`);
`shared_props_base` adds `TintableControlProps` to its base set;
`restricted_colors` still validates any re-declared `tint` as `LiquidColor`.

## Amendment (2026-07-11) — Link joins the tintable+sized controls (LQ-721)

`Link` originally shipped as a fixed-geometry, restricted-variant control (its
spec cited this ADR for the non-sizable stance). LQ-721 makes `Link` the shared
base `ShareLink` composes, so it must carry ShareLink's full surface — the
complete `ButtonVariant` set and the `small · regular · large` size axis. `Link`
therefore moves to `extends SizedControlProps, TintableControlProps` (the
tintable+sized pattern already sanctioned above, line "a tintable+sized control
`extends SizedControlProps, TintableControlProps`"). No checker changes: it
reaches `SizedControlProps` through its heritage, so `size_sized_controls_only`
and `shared_props_base` accept it unchanged. This is a per-component application
of the existing hierarchy, recorded here because Link's earlier spec named this
ADR as the authority for its (now-lifted) non-sizable stance.

## Amendment (2026-11-28) — Icon is a glyph, not a glass surface

`Icon` does not extend `PresentationalProps`. Its SVG contract exposes optional
canonical `size`, `tint`, `className`, `Ref<SVGSVGElement>` and accessibility
attributes, with mutually exclusive registered-name and custom-`glyph` paths.
It accepts no `material`, `perf`, `asChild` or `children`. The SVG uses tokens
for dimensions and foreground color; it does not own material or interaction.
This corrects the earlier Icon example without changing the public API.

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
