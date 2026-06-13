# ADR-0018 — Public component API surface and data-attribute namespace

- **Status:** Accepted
- **Date:** 2026-06-13
- **Relates to:** [LQ-702] · component era · ADR-0014 (glass), ADR-0017

## Context

Button established a shape by example: a named `Button` export, a `ButtonProps`
type, a forwarded ref, `asChild` composition, and `data-*` attributes for state.
With many components incoming, "by example" is not enough — the surface every
component presents must be locked so consumers, the engine, and tooling can rely
on it. In particular the `data-glass-*` namespace is owned by the glass engine
(`useGlass` writes `data-glass-material`, `-perf`, `-backdrop`, `-shape`); a
component must not collide with it when expressing its own state.

## Decision

**Every component presents the same public surface.**

- Exports the component as a **named** export `<Name>` and its props type as a
  named export `<Name>Props` (no default exports — also ADR per `no_default_export`).
- **Forwards a ref**: either a React 19 `ref` prop on `<Name>Props` or
  `React.forwardRef`.
- Supports `asChild` (Slot composition) where a single-child merge is meaningful.
- **Attribute namespace is split:** component state uses `data-<state>`
  (`data-checked`, `data-disabled`, `data-size`, …); `data-glass-*` is reserved
  for the engine and must not be written by component source.

Enforced by `component_api` (pre-commit, tree-sitter): asserts the two named
exports, ref forwarding, and bans `data-glass-*` writes in `<name>.tsx`.

## Consequences

- A component is interchangeable in tooling and docs because its surface is
  predictable; the engine's attribute contract cannot be shadowed by a control.
- `asChild` stays a convention (not hard-checked) since its applicability is
  component-specific; the export + ref + namespace rules are deterministic.

## Rejected alternatives

- **A generic `as` prop** instead of `asChild`. Rejected for Button (D4, LQ-521);
  Slot composition keeps the rendered element a single `<button>`/child.
- **Free attribute naming.** Invites `data-glass-*` collisions and makes the
  engine's negotiated attributes ambiguous to read in the DOM.
