# ADR-0024 — Restricted system-colour palette for a control's accent

- **Status:** Accepted
- **Date:** 2026-06-14
- **Relates to:** [LQ-710] · component era · ADR-0021 (shared props base), ADR-0023 (control hierarchy), ADR-0019 (a11y colour-only), ADR-0003 (tokens-only CSS)

## Context

ADR-0021 placed `tint` — the web analogue of SwiftUI's `.tint(_:)` modifier —
on the shared base, typed against the era-one `LIQUID_TINTS` vocabulary. That
list led with `accent` (the platform default, systemBlue today) and was, in
spirit, "the system accents." But `accent` is an implicit passthrough: a
control tinted `accent` renders whatever the platform default happens to be,
so the rendered colour is not knowable from the prop alone. For a control
library that mirrors Apple's system colours, the accent a control draws should
be one concrete, named system colour — not "whatever accent is configured."

A second concern is increased-contrast. ADR-0019 established that accessibility
is colour-only: under `prefers-contrast: more` the engine swaps each colour for
its increased-contrast (`-ic`) sibling via the theme, and is *never* demoted.
That swap must remain the theme's job — a control author must not be able to
reach for an `-ic` colour by hand, or the colour-only contract forks.

## Decision

**A control's accent (`tint`) is restricted to `LiquidColor` — the thirteen
Apple system colours, named explicitly, with no implicit "system accent"
passthrough and no `-ic` counterparts settable by hand.** The vocabulary is the
`LIQUID_COLORS` constant in
`packages/@liquidify/react/src/liquid-component-props.ts`:

> `red`, `orange`, `yellow`, `green`, `mint`, `teal`, `cyan`, `blue`,
> `indigo`, `purple`, `pink`, `brown`, `gray`

`LiquidColor` is `(typeof LIQUID_COLORS)[number]` — the restricted tint
vocabulary `LiquidBaseProps.tint` exposes (ADR-0023). It differs from the
legacy `LIQUID_TINTS` set on two points: `cyan` is added, and `accent` is
intentionally dropped — a control must pick a concrete system colour, not defer
to a platform default. Values resolve via `data-tint` attribute selectors in
the CSS layer, tokens-only (ADR-0003); no raw colour appears in source.

The increased-contrast (`-ic`) counterparts are **never** named by a control or
a consumer. They apply automatically, through the theme alone, under
`prefers-contrast: more` (ADR-0019). The thirteen-name palette is the entire
surface an author or consumer ever writes.

## Consequences

- A control's rendered accent is one of thirteen knowable system colours;
  there are no arbitrary colours and no implicit accent passthrough, so the
  prop value fully determines the colour.
- The `-ic` swap stays a theme concern (ADR-0019). A control author cannot fork
  the colour-only contrast contract by hard-naming an increased-contrast colour.
- A component that re-declares `tint` must keep the restricted type; one that
  inherits the base `tint?: LiquidColor` is correct by construction.

This is enforced by two checkers:

| Checker | Rule |
| --- | --- |
| `restricted_colors` | A component that re-declares a `tint` prop on its `<Name>Props` must type it as `LiquidColor`, or a narrowing `Extract<LiquidColor, …>` subset, and nothing else. `string`, the legacy `LiquidTint`, and inline string-literal unions are rejected. A component that does not re-declare `tint` inherits the correct base type and passes trivially. |
| `no_raw_css_units` | The tokens-only CSS rule (ADR-0003): a colour is a `var(--lq-*)` token resolved by `data-tint` selectors, never a raw colour value in source. |

## Rejected alternatives

- **Keep the open `LIQUID_TINTS` vocabulary with `accent`.** The `accent`
  passthrough hides the rendered colour behind a platform default; for a
  system-colour library the accent should be one concrete, named colour.
- **Allow a free-form `string` tint mapped to CSS custom properties.** Defeats
  the whole point of a fixed palette and invites raw colours back into source,
  re-opening the ADR-0003 surface the tokens-only rule closed.
- **Expose the `-ic` colours as nameable tints.** Lets an author hard-code a
  high-contrast colour, forking the colour-only contrast contract ADR-0019
  keeps entirely in the theme.
