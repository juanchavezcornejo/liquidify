# ADR-0008: In-house motion engine (`@liquidify/motion`)

**Status:** Accepted

## Context

Two glass motion tracks need spring-eased animation, not linear interpolation
(which reads mechanical against Apple's spring-damped material): the **backdrop
warp** (Chrome-only animated SVG displacement, §24.3) and the **liquid lens**
(the interaction-driven press / drag morph of the flagship controls, §24.10).
Both are continuous, input-driven curves that cannot be pre-declared as
keyframes, and both must honour `prefers-reduced-motion`.

What is missing is a runtime that integrates a damped spring on a shared frame
loop with the right motion curve.

Options considered for the motion runtime:

- **`framer-motion` / `motion`** — heavyweight, opinionated component model,
  pulls a large runtime; conflicts with the tokens-only + no-runtime-dep posture.
- **`react-spring`** — lighter, but still a runtime dependency and a second
  animation model to reconcile with WAAPI.
- **`gsap`** — license + bundle weight, imperative timeline model overkill here.
- **In-house thin layer over WAAPI + a spring integrator + a frame scheduler.**
  Chosen.

## Decision

Motion is a **first-party `@liquidify/motion` package**, not a runtime
dependency. It composes:

1. **WAAPI** (`Element.animate`) for any keyframed transition that can be declared
   — browser-native, off-main-thread where the engine allows, no runtime cost.
2. A **spring integrator** (pure function: state + target + dt → next state) for
   the continuous, input-driven warp and lens curves, which cannot be
   pre-declared as keyframes.
3. A **frame scheduler** (single rAF loop, shared across surfaces) so N glass
   surfaces animating do not each hold their own rAF.

The framework-neutral controllers that consume these — the warp controller and
the liquid lens — live in `@liquidify/glass`; this package stays React-free.

The spring integrator and scheduler are **pure and unit-tested**; the WAAPI and
controller edges are covered by Playwright. No third-party animation runtime
ships in the bundle.

A `waapi_present` check (pre-commit) will require WAAPI usage once motion tokens
appear in a surface, so a future contributor cannot silently reintroduce a
`setInterval`/manual-tween path that bypasses the engine.

## Consequences

**Easier:**

- One motion model, one scheduler, tokens stay the single source of truth.
- Zero animation runtime in the shipped bundle (bundle-hygiene gate stays green).
- The spring math is testable in isolation; motion fidelity is debuggable.

**Harder / to watch:**

- We own the spring + scheduler correctness (mitigated by unit tests).

## Supersedes

None. Extends ADR-0004 (glass engine styling) and ADR-0006 (fidelity).

## Amendment — 2026-06-12 · LQ-511 (era two · §24)

The in-house motion engine stands; with the cinematic tier dropped (§24 D2 ·
ADR-0011) there is **no L4 and no WebGL uniform**. The spring integrator +
shared-rAF scheduler drive the Chrome backdrop **warp** (animated SVG
displacement, §24.3) and the **liquid lens** (interaction morph, §24.10), both
CSS/SVG only and capture-free (D1). The WAAPI + spring + shared-rAF architecture
and the `waapi_present` check carry forward intact.
