# ADR-0009: Motion sensors and accessibility gating

**Status:** Accepted

## Context

The pointer-tracked specular (dim 9) and device-tilt parallax (dim 10) read live
input — `pointermove` and `deviceorientation`. Both are accessibility- and
privacy-sensitive:

- Vestibular users must not be subjected to motion they did not ask for.
  `prefers-reduced-motion: reduce` is a hard signal.
- `deviceorientation` requires an explicit permission grant on iOS Safari
  (`DeviceOrientationEvent.requestPermission()`), and is absent on most desktops.
- Screenshot determinism: the visual-grading loop and the regression baselines
  must never depend on live sensor values, or every capture flakes.

## Decision

### 1. Reduced-motion is authoritative

When `prefers-reduced-motion: reduce` matches, the motion engine **does not bind**
pointer or orientation listeners and the light position stays at the token
resting value (`light-x`/`light-y`). This is the default in all Playwright
captures (`emulateMedia({ reducedMotion: "reduce" })`).

### 2. Sensors are feature-detected and permission-gated

- Pointer motion binds only on devices with a fine pointer
  (`matchMedia("(pointer: fine)")`).
- `deviceorientation` binds only after a user-gesture-driven
  `requestPermission()` resolves `"granted"` where that API exists; elsewhere it
  falls back to feature detection of the event.
- No sensor is ever required for the surface to render — they only retarget an
  already-painted highlight.

### 3. Scripted pose overrides live input (grading + tests)

A surface accepts an explicit light pose via query params (`?lightx=&lighty=`)
that the panels page threads into `uLight`. When a pose is supplied, live sensors
are ignored. This is how dims 9/10 are graded deterministically: a **frozen
pose** proves the highlight lands where instructed, without a live sensor in the
capture. Convergence on these dims is scored as pose-correctness, not a live
vision ≥9 (see `docs/fidelity-rubric.md`).

## Consequences

**Easier:**

- Accessible by construction; reduced-motion users get a static, correct surface.
- Deterministic captures: no sensor enters a screenshot.

**Harder / to watch:**

- iOS permission flow is a user-gesture dance the consuming app must trigger; the
  engine exposes the hook but cannot grant permission itself.

## Supersedes

None. Depends on ADR-0008 (motion engine).

## Amendment — 2026-06-12 · LQ-511 (era two · §24)

Sensor gating and the deterministic-pose protocol are unchanged; the **light pose now targets
the L3 surface light, not an L4 `uLight` uniform** (§24 D2 · ADR-0011).

- The scripted pose (`?lightx=&lighty=`) threads into `--lq-glass-light-x/y` for the L3
  surface light; the L4 shader path it once fed is gone with the cinematic tier.
- Reduced-motion authority, fine-pointer / `deviceorientation` permission gating, and
  frozen-pose grading all carry forward verbatim — they govern the surface-light track that
  exists in every browser (§24.10), not a GPU pass.
