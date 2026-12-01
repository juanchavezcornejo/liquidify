# ADR-0019 — Increased contrast palette and opaque readability floor

- **Status:** Accepted
- **Clarified:** 2026-12-01 — LQ-903, bounded recipes and accepted normal-mode contrast limits
- **Date:** 2026-06-14
- **Amended:** 2026-11-28 — LQ-903, approved opaque readability fallback
- **Supersedes (in part):** [ADR-0010] — the `prefers-contrast` /
  `prefers-reduced-transparency` material demotion.
- **Relates to:** [LQ-534] · [LQ-532] · §04 D6 · [ADR-0011]

## Context

ADR-0010 made every surface demote to the `frosted` material under
`prefers-reduced-transparency: reduce` **or** `prefers-contrast: more`, and
`<IncreaseContrast level="on">` forced the same demotion (it set the material to
`frosted` in `useGlass` and dropped the refraction warp in `glass.css`).

That conflated two unrelated axes. "Increase contrast" is a request about
**colour** — labels, borders, fills should hit a higher-contrast palette. It is
not a request to change the *material*: blur, saturation, the refraction warp,
and the specular are the glass identity and must stay constant. Demoting the
engine made high-contrast surfaces look like a different component, and
`prefers-reduced-transparency` (a transparency signal, not a contrast one) was
swept into the same block for no principled reason.

## Decision

**Increased contrast remaps colours and supplies an opaque readability fill.
Material selection, blur, refraction and geometry remain unchanged.**

LQ-903 measured primary and secondary text over light, dark and gradient
backdrops in Chromium, Firefox and WebKit. Palette remapping alone failed to
keep text readable on transparent glass (clear/light over black reached
1.08:1 for primary text). The approved amendment prioritizes readability in
increased-contrast mode over preserving transparency. Normal mode is unchanged.

1. Every colour token has an increased-contrast (`-ic`) sibling
   (`--lq-color-<name>-ic[-light|-dark]`, [ADR-0010]→[LQ-534]). Achromatic
   values (pure white/black, near-black labels), the **glass-tint** material
   tokens, and backgrounds map to themselves; translucent neutrals raise alpha;
   chromatics use Apple's accessible variants.
2. Both the OS preference (`@media (prefers-contrast: more)`, the *auto* path,
   scoped to `:root`) and an app-forced `<IncreaseContrast level="on">` (which
   stamps `data-glass-contrast="on"`) remap each base colour token to its `-ic` sibling in `glass.css`.
   Glass surfaces also receive an opaque `background-color` using
   `light-dark(var(--lq-color-bg-primary), var(--lq-color-fg-primary))`.
   The existing achromatic token pair follows the nearest Theme. Descendants
   resolve the higher-contrast palette through the cascade.
3. `glass-tint*` is deliberately **not** remapped, the material settings remain unchanged. The opaque fill is a
   readability exception to the original transparency-preservation rule. No `backdrop-filter`, `filter`, `blur()`, `url()`, `box-shadow`,
   or `transform` may appear in a `[data-glass-contrast]` or `prefers-contrast`
   rule — guarded by the `contrast_color_only` checker.
4. `prefers-reduced-transparency: reduce` is **unhandled** — it is a
   transparency signal, not a colour one, and may not touch the engine.
5. `useGlass` no longer forces `frosted` under contrast; the material follows
   the normal `prop ?? context ?? default` chain. `data-glass-contrast="on"` is
   still stamped (the colour-remap hook).

The `forced-colors: active` and no-`backdrop-filter` **solid floors** from
ADR-0010 are unchanged — those are mandatory OS/engine-support modes, not the
"increase contrast" path, and legitimately replace the surface.

## Consequences

- Normal-mode transparency and default colours remain unchanged. The LQ-903
  normal-mode contrast finding is an accepted design limitation, not a repaired
  failure. Even a white backdrop in light appearance does not make every
  secondary label or blue action readable at ordinary text sizes.
- The measured normal recipe covers primary text on white in light appearance
  and black in dark appearance. The increased-contrast recipe covers primary
  and secondary text plus the default blue action over white, black and gradient
  backdrops. Claims are limited to the measured materials, themes and engines;
  arbitrary tints and user overrides require their own contrast evidence.
- High-contrast surfaces retain their material settings but appear opaque.
- App forcing is local to each stamped surface; an inner `off` or `auto`
  cancels an ancestor app `on`. OS increased contrast still applies.
- Forced-colors system backgrounds override the readability fill.
- Custom colour tokens remain supported; authors must verify contrast when
  overriding the achromatic pair or foreground colours.
- The `-ic` remap lives entirely in CSS (`glass.css` + the token layer), so it
  is SSR-safe and needs no re-render (ADR-0009, CSS-first).
- Deterministic guards: `contrast_color_only` rejects any engine declaration in
  a contrast rule; `ic-color.test` asserts every base token has an `-ic` sibling
  and that `glass-tint` / achromatics are identity.
- Breaking change (no back-compat): the material-token codegen no longer
  emits the demotion `@media` block, and `glass.css` / `useGlass` / the provider
  tests change together.

## Rejected alternatives

- **Keep the frosted demotion for `prefers-contrast`.** Changes the material
  identity for a colour request; the two axes are orthogonal.
- **Render a DOM wrapper from `<IncreaseContrast>` to stamp the attribute
  higher.** Kept it a zero-DOM context (ADR-0011); the per-surface stamp plus the
  document-level `prefers-contrast` `:root` remap covers both paths.
- **Bump `glass-tint` for contrast.** A translucent tint cannot guarantee
  readable text over arbitrary backdrops. Use the opaque fill instead.
