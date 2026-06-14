# ADR-0021 — Accessibility is colour-only; the glass engine is never demoted

- **Status:** Accepted
- **Date:** 2026-06-14
- **Supersedes (in part):** [ADR-0012] — the `prefers-contrast` /
  `prefers-reduced-transparency` material demotion.
- **Relates to:** [LQ-534] · [LQ-532] · §24 D6 · [ADR-0013]

## Context

ADR-0012 made every surface demote to the `frosted` material under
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

**Accessibility is colour-only. The glass engine is never demoted by an a11y
preference.**

1. Every colour token has an increased-contrast (`-ic`) sibling
   (`--lq-color-<name>-ic[-light|-dark]`, [ADR-0012]→[LQ-534]). Achromatic
   values (pure white/black, near-black labels), the **glass-tint** material
   tokens, and backgrounds map to themselves; translucent neutrals raise alpha;
   chromatics use Apple's accessible variants.
2. Both the OS preference (`@media (prefers-contrast: more)`, the *auto* path,
   scoped to `:root`) and an app-forced `<IncreaseContrast level="on">` (which
   stamps `data-glass-contrast="on"`) do **exactly one thing**: remap each base
   colour token to its `-ic` sibling, in `glass.css`. Descendants resolve the
   higher-contrast palette through the cascade.
3. `glass-tint*` is deliberately **not** remapped, so the material is provably
   untouched. No `backdrop-filter`, `filter`, `blur()`, `url()`, `box-shadow`,
   or `transform` may appear in a `[data-glass-contrast]` or `prefers-contrast`
   rule — guarded by the `contrast_color_only` checker.
4. `prefers-reduced-transparency: reduce` is **unhandled** — it is a
   transparency signal, not a colour one, and may not touch the engine.
5. `useGlass` no longer forces `frosted` under contrast; the material follows
   the normal `prop ?? context ?? default` chain. `data-glass-contrast="on"` is
   still stamped (the colour-remap hook).

The `forced-colors: active` and no-`backdrop-filter` **solid floors** from
ADR-0012 are unchanged — those are mandatory OS/engine-support modes, not the
"increase contrast" path, and legitimately replace the surface.

## Consequences

- High-contrast surfaces keep their exact glass material; only colours shift.
- The `-ic` remap lives entirely in CSS (`glass.css` + the token layer), so it
  is SSR-safe and needs no re-render (ADR-0011, CSS-first).
- Deterministic guards: `contrast_color_only` rejects any engine declaration in
  a contrast rule; `ic-color.test` asserts every base token has an `-ic` sibling
  and that `glass-tint` / achromatics are identity.
- Breaking change (v1, no back-compat): the material-token codegen no longer
  emits the demotion `@media` block, and `glass.css` / `useGlass` / the provider
  tests change together.

## Rejected alternatives

- **Keep the frosted demotion for `prefers-contrast`.** Changes the material
  identity for a colour request; the two axes are orthogonal.
- **Render a DOM wrapper from `<IncreaseContrast>` to stamp the attribute
  higher.** Kept it a zero-DOM context (ADR-0013); the per-surface stamp plus the
  document-level `prefers-contrast` `:root` remap covers both paths.
- **Bump `glass-tint` for contrast.** That *is* changing the glass; excluded.
