# ADR-0026 — Equal thumb↔track padding; one pad token feeds both axes

- **Status:** Accepted
- **Date:** 2026-06-15
- **Relates to:** [LQ-712] · component era · ADR-0023 (control presentational hierarchy), ADR-0003 (CSS units, rem-primary, tokens-only), ADR-0025 (absolute units forbidden)

## Context

The three sizable controls — Toggle, Slider, Segmented (ADR-0023) — each have a
moving element (a thumb, or a selected indicator) that rests inside a track with
a gap on all four sides. That gap is the control's resting "ring": the
top/bottom inset (vertical) and the left/right end inset (horizontal). To read
correctly against the Apple reference the ring must be *uniform* — the same gap
on every side — and it must stay uniform across a state change (a toggle flip, a
slider value change, a segmented selection move), including when the moving
element sits on an END segment or rail end.

Before LQ-712 each control set the two axes from *different* sources. The
vertical gap fell out of `(track-h − thumb-h)/2`, while the horizontal rest
inset was a separate expression — a bare half-pill clamp (`thumb-w / 2`), a
hardcoded inset, or a per-size override. Two independent sources drift: a tweak
to one axis, or a `[data-size]` / `[data-count]` override that touched only one,
silently broke the uniform ring. The gaps looked equal at the default size and
diverged elsewhere, which is exactly the kind of regression a human reviewer
does not catch by eye.

Tick 1 (commit `ff0f80f`) unified each control onto a single pad token —
`--lq-toggle-pad`, `--lq-slider-pad`, `--lq-segmented-pad` — used for BOTH axes:
the vertical inset as `track-h − 2·pad` (so the top/bottom gap *is* the pad), and
the horizontal rest inset / clamp / column built from the same pad (so the
end-gap *is* the pad too). This ADR records that decision and locks it with
enforcement so it cannot quietly regress.

## Decision

**A control's thumb/indicator inset on both axes derives from one
`--lq-<comp>-pad` token.** The vertical thumb height is `track-h − 2·pad` and the
horizontal rest inset/clamp/column references the same `var(--lq-<comp>-pad)`
(directly, or through an alias custom property whose own value is that pad). As a
consequence the horizontal and vertical thumb↔track gaps are EQUAL by
construction — both are the pad — and they stay equal across every state change
and every `[data-size]` / `[data-count]` variant, because there is only one
source to keep in sync.

This is enforced by two layers:

- the **`padding_symmetry`** pre-commit checker (structural). For each control
  block in `packages/*/src/styles.css` — comps detected by the
  `--lq-<comp>-pad` token name, auto-extending to future control dirs — it
  asserts (1) a `--lq-<comp>-pad` custom property is declared, (2) the vertical
  thumb height (`thumb-h` / `rest-h` / `indicator-h`) is the single-pad inset
  `calc(… track-h … − 2·var(--lq-<comp>-pad) …)`, and (3) the horizontal inset
  (`hpad` / `clamp-rest` / `col-w`) references that same pad. It flags a control
  whose two axes come from different sources — a `clamp-rest` built from a bare
  half-pill with no pad term, a per-size override that re-declares the height
  inset without the pad, or a thumb-inset (`track-h − 2·X`) with no pad token
  declared at all;
- the **`@geometry`** e2e test (runtime). In each control's
  `*.e2e.spec.ts` it measures the moving element's `boundingBox()` against the
  track's and asserts the inset is symmetric — top gap == bottom gap, and the
  left/right end-gap (when the element is at a rail/segment END) equals the top
  gap — within ~1px subpixel tolerance, BOTH at initial render AND after a state
  change. The structural checker proves the *source* is single; the e2e proves
  the *rendered* gaps are actually equal before and after motion.

The pad token is itself a `var(--lq-*)` length token, so this sits on top of the
tokens-only rule (ADR-0003) and its absolute-unit closure (ADR-0025); the pad is
never a raw value.

## Consequences

- A control author cannot land a control whose horizontal and vertical
  thumb↔track gaps come from different sources; the checker names the diverging
  declaration at pre-commit on a single commit's changed `styles.css`.
- A `[data-size]` or `[data-count]` override that re-declares one axis' inset
  without the pad is caught structurally (the override value is checked, not just
  the base rule), and the visible regression is caught at runtime by the
  `@geometry` test's before/after-state assertions.
- The rule auto-extends: any future control dir that adopts the
  `--lq-<comp>-pad` convention is checked with no allow-list edit; a control that
  insets its thumb from the track without declaring a pad token is flagged for
  the missing anchor.
- The ring is uniform by construction, not by inspection — the property the
  reference demands is now structurally guaranteed rather than eyeballed.

## Rejected alternatives

- **Leave the two axes as independent expressions and rely on review.** This is
  precisely what drifted before LQ-712: the gaps matched at the default size and
  diverged on an override, invisible to a human reviewer. The cost of a
  non-uniform resting ring in shipped component CSS is what the single-pad rule
  makes impossible.
- **Enforce only at runtime (the `@geometry` e2e).** The e2e proves the rendered
  gaps for the stories it drives, but the structural checker proves the *source*
  is single for every size/count variant on every commit, with fast local
  feedback and no Storybook/Chromium dependency. The two layers are
  complementary: structure pre-commit, pixels in e2e.
- **A separate horizontal-pad token kept "equal by convention" to the vertical
  pad.** Two tokens that must stay equal are two tokens that can drift; one token
  feeding both axes removes the failure mode entirely.
