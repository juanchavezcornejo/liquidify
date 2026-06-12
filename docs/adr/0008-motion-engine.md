# ADR-0008: In-house motion engine (`@liquidify/motion`)

**Status:** Accepted

## Context

Fidelity dimensions 9 (pointer-tracked specular) and 10 (device-tilt parallax)
require animating the L3/L4 light position (`--lq-glass-light-x/y`,
`uLight`) over time with spring easing — not linear interpolation, which reads
as mechanical against Apple's spring-damped highlights.

The engine already exposes the resting light tokens (`light-x`, `light-y` in
`raw/<platform>/glass-engine.json`) and the L4 shader will take a `uLight`
uniform. What is missing is the runtime that drives those values from input
(pointer, device orientation) with the right motion curve, while honouring
`prefers-reduced-motion`.

Options considered for the motion runtime:

- **`framer-motion` / `motion`** — heavyweight, opinionated component model,
  pulls a large runtime; conflicts with the tokens-only + no-runtime-dep posture.
- **`react-spring`** — lighter, but still a runtime dependency and a second
  animation model to reconcile with WAAPI.
- **`gsap`** — license + bundle weight, imperative timeline model overkill here.
- **In-house thin layer over WAAPI + a spring integrator + a frame scheduler +
  sensor adapters.** Chosen.

## Decision

Motion is a **first-party `@liquidify/motion` package**, not a runtime
dependency. It composes:

1. **WAAPI** (`Element.animate`) for any keyframed transition that can be declared
   — browser-native, off-main-thread where the engine allows, no runtime cost.
2. A **spring integrator** (pure function: state + target + dt → next state) for
   the pointer/tilt-driven light position, which is continuous and cannot be
   pre-declared as keyframes.
3. A **frame scheduler** (single rAF loop, shared across surfaces) so N glass
   surfaces animating the light do not each hold their own rAF.
4. **Sensor adapters** (pointer, `deviceorientation`) behind the a11y gate of
   ADR-0009.

The spring integrator and scheduler are **pure and unit-tested**; the WAAPI and
sensor edges are covered by Playwright. No third-party animation runtime ships in
the bundle.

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
- Sensor permission/feature-detection is on us (ADR-0009 governs it).

## Supersedes

None. Extends ADR-0004 (glass engine styling) and ADR-0006 (fidelity).

## Amendment — 2026-06-12 · LQ-511 (era two · §24)

The in-house motion engine stands; its target **re-keys to L3 only — there is no L4**
(§24 D2 · ADR-0011).

- **No `uLight` / WebGL uniform.** The "L3/L4 light position" the Context above names is now
  the L3 surface-light position alone (`--lq-glass-light-x/y`); the dropped L4 shader and its
  `uLight` uniform are gone with the cinematic tier. Surface light is animated on the glass
  surface itself — tint / specular / sheen, cross-browser — per §24.10.
- **Spring integrator + scheduler + sensor adapters are unchanged.** They drive
  `--lq-glass-light-x/y` through `useGlassLight`, not a GPU uniform. The WAAPI + spring +
  shared-rAF architecture and the `waapi_present` check carry forward intact.

Backdrop *warp* (Chrome-only animated SVG displacement, §24.3) is a separate track from
surface light and uses neither WebGL nor capture (D1).
