# ADR-0017 — Semantic HTML and the per-component ARIA contract

- **Status:** Accepted
- **Date:** 2026-06-13
- **Relates to:** [LQ-702] · component era · ADR-0005 (HIG authoritative), ADR-0016

## Context

Liquid Glass is a visual material, but a component is first an accessible
control. The risk with a heavily-styled glass surface is "div soup" — interactive
behaviour bolted onto non-semantic elements, losing native focus, roles, and
keyboard support. Apple HIG is the authoritative reference (ADR-0005); WAI-ARIA
APG is the web realisation. We already lint generic a11y; the gap is a binding
contract per component (e.g. a switch must carry `role="switch"` + `aria-checked`).

## Decision

**Components are built on native semantic elements; ARIA is contractual, not
decorative.**

- The interactive root is a native element (`<button>`, `<input>`, `<a>`, …) or
  carries an explicit, valid `role`. No interactive handlers on bare `<div>`s.
- Each component's `## Accessibility` spec section names the required role and
  `aria-*` attributes and the keyboard map; these are the acceptance contract.
- Keyboard interaction follows the WAI-ARIA APG pattern for the control verbatim.

Enforced in two layers (deterministic-first):
- **Biome a11y rules** (already all `error`: `useSemanticElements`,
  `useAriaPropsForRole`, `useFocusableInteractive`, `useKeyWithClickEvents`, …)
  catch generic semantic/role violations at pre-commit.
- **e2e axe** via `runAxeWithHigPolicy` (ADR-0005) plus per-state tests assert
  the component-specific `aria-*` contract at pre-push.

## Consequences

- Native elements give focus, roles, and keyboard handling for free; the glass
  surface is styling over a correct control, never a replacement for it.
- The contract lives in the spec, so `state_coverage` and e2e can check that
  each declared state (and its ARIA reflection) is actually exercised.

## Rejected alternatives

- **ARIA-only on generic elements** (`<div role="switch">` everywhere).
  Reproducible but fragile — loses native semantics and invites the exact
  keyboard/focus bugs the APG patterns exist to prevent.
- **Trusting Biome alone.** Generic rules cannot know that *this* component must
  be a switch with `aria-checked`; the per-component contract closes that gap.
