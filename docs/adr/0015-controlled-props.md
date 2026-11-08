# ADR-0015 — Controlled/uncontrolled contract for value-bearing controls

- **Status:** Accepted
- **Date:** 2026-06-13
- **Relates to:** [LQ-702] · component era · ADR-0016

## Context

The component era opens with a wave of form controls (Toggle, Slider, Picker,
TextField, …). Each carries state. Left unspecified, every control would invent
its own state API — `selected`/`onSelect` here, `value`/`onValueChange` there —
and consumers would relearn the shape per component. React's own idiom is
controlled + uncontrolled via a `value`/`defaultValue` pair plus `onChange`.

## Decision

**Every value-bearing control exposes one fixed state API:** a controlled value
(`value`, or `checked` for boolean controls), its uncontrolled seed
(`defaultValue` / `defaultChecked`), and `onChange`.

- A component is value-bearing iff its spec's `## Interaction` section declares
  `controlled: yes`. Non-value controls (Button) carry no marker and are exempt.
- Boolean controls use the `checked`/`defaultChecked` pair; all others use
  `value`/`defaultValue`. `onChange` is always present.
- Uncontrolled is the default render path; passing the controlled prop switches
  the control to controlled mode (standard React precedence).

Enforced by `controlled_props` (pre-commit): when the spec opts in, the
`<Name>Props` interface must contain the controlled prop, the default prop, and
`onChange`. AST-checked via tree-sitter (`_component_ast.py`).

## Independent secondary state

A composite component can own additional independent state alongside its primary
value (for example table sorting or a split view's preferred compact column).
Each secondary axis must expose a complete named triad: `axis`, `defaultAxis`,
`onAxisChange`. It uses the same shared controllable-state behavior, controlled
precedence, one-time uncontrolled seed, semantic next-value callback, and no-op
suppression as the primary axis. Secondary axes do not replace the standard
primary `value`/`defaultValue`/`onChange` contract.

Declare each in `## Interaction` using an explicit machine-readable line:

```
controlled-axis: sortOrder / defaultSortOrder / onSortOrderChange
```

`controlled_props` validates all three names on the effective public props
surface. A component with secondary presentation state only can declare those
axes without `controlled: yes`; the latter still denotes a primary value.
Named presentation states do not introduce aliases for the same state. All
state channels remain independently controllable and application routing stays
outside the component.

## Consequences

- Consumers learn the state shape once and reuse it across the catalog.
- The spec is the single switch that turns the contract on, keeping the checker
  deterministic and free of guesswork about which components are value-bearing.

## Rejected alternatives

- **Per-component bespoke handlers** (`onToggle`, `onSelect`). Maximally
  descriptive, but forces consumers to relearn each control and blocks generic
  form adapters.
- **Controlled-only.** Simpler to implement but pushes trivial state management
  onto every consumer; uncontrolled is the ergonomic default React users expect.
