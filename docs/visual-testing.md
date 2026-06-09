# Visual testing the glass engine

The glass engine is tuned constantly, and pixels are coupled: a shared token
(`saturate`, `displacementScale`, material blur, tint) feeds every surface, so a
single whole-component screenshot turns one intentional change into a cascade of
unrelated red. This pipeline decouples that by pushing every *deterministic*
assertion down to the cheapest tier that can hold it, and reserving pixels for
what is genuinely emergent.

```
  few   Tier 3 — composite acceptance (pixels)      emergent compositing only
  some  Tier 2 — per-axis layer isolation (pixels)  one param → one baseline set
  many  Tier 1 — parameter goldens (vitest text)    deterministic, surgical diff
        + WebKit/Safari coverage · fidelity board
```

## Tier 1 — parameter goldens (vitest)

`packages/@liquidify/glass/src/glass-surface-vars.golden.test.ts` and
`layers/glass-filter-tree.golden.test.tsx` snapshot the engine's deterministic
output as **text**: the composed `--lq-glass-*` custom properties, every layer
builder's `.vars()`, and the 14 SVG filters (displacement scale per
material × perf, lens/edge data-URIs, primitive graph).

Retune a token and exactly the affected block diffs — a self-naming change you
read in the PR, not a screenshot:

```bash
pnpm --filter @liquidify/glass test          # see which golden block moved
pnpm --filter @liquidify/glass test -u       # accept the intentional change
```

Decoupling is real: changing `--lq-glass-engine-saturate` fails only the
surface-vars goldens; the filter-tree goldens stay green.

## Tier 2 — per-axis layer isolation (Playwright)

`apps/playground/src/lab/GlassIsolation.stories.tsx` renders one
`GlassIsolationSwatch` that suppresses all but one engine layer
(`refraction` = L1, `frost` = L2, `tintRim` = L3, `composite` = all).
`apps/playground/src/lab/__e2e__/glass-isolation.e2e.spec.ts` captures a
baseline **per axis**, so the directory itself is the decoupling boundary:

```
tests/__screenshots__/.../glass-isolation.e2e.spec.ts/<project>/<isolate>/<platform>-<material>-<perf>.png
```

- retune `saturate`                       → only `frost/*` diff
- retune a material displacement multiplier → only `refraction/<material>` diff
- retune the tint / specular tokens         → only `tintRim/*` diff

The story is driven by plain `?m=&p=&iso=` query params (Storybook's `args` URL
param is ignored by this build; plain params survive on the iframe URL). Platform
rides the `labPlatform` global.

## Tier 3 — composite acceptance

A small set of full-component screenshots for genuine emergent compositing under
a real backdrop (`button.e2e.spec.ts`, `button.refraction.e2e.spec.ts`). Keep
this set *small* — most correctness lives in Tier 1/2.

## Accept-an-intentional-change workflow

A token tune is a deliberate act, not a panic. When a change is intentional:

1. Run the relevant tier and **read the diff** (text golden, or the Playwright
   HTML report's side-by-side for pixels):
   ```bash
   pnpm -w exec playwright show-report      # after a failing run
   ```
2. Confirm the blast radius matches intent — only the axis you touched should be
   red. If an *unrelated* axis is red, that is a real regression; stop.
3. Accept just that axis:
   ```bash
   # Tier 1
   pnpm --filter @liquidify/glass test -u
   # Tier 2/3 — scope to the project and spec you changed
   pnpm -w exec playwright test --project=visual <spec> --update-snapshots
   ```
4. Review the resulting baseline diff in the PR like any other change.

## Cross-browser (Chromium + Safari)

Two Playwright projects (`playwright.config.ts`):

- **`visual`** (Chromium) — the primary engine; the pre-push gate selects it.
- **`visual-webkit`** (Safari) — runs only `@safari`-tagged specs (the isolation
  baselines + the survival contract), with its own baseline directory.

**Finding (WebKit 26):** Safari *retains* `url(#filter)` in the computed
`backdrop-filter` but does **not paint** SVG filters there — the refraction warp
does not render on Safari. The frost (blur + saturate), tint, and rim **do**
render, so glass still reads as glass. The `visual-webkit` isolation baselines
document this permanently (compare `visual/refraction-*` vs
`visual-webkit/refraction-*`), and
`apps/playground/src/lab/__e2e__/glass-safari-fallback.e2e.spec.ts` pins the
guarantee that the frost material layer never collapses on Safari. If Safari
ever ships SVG-filter backdrop support, the baseline diff will surface it.

```bash
pnpm -w exec playwright install webkit        # one-time, matching binary
pnpm -w exec playwright test --project=visual-webkit
```

## The gate

`scripts/checks/visual_regression.py` (pre-push) detects changed components, then
runs their `@visual` screenshot specs under the `visual` project against the
committed baselines.

It is **hard**: a changed component with no committed visual baseline is an
error. A new component lands its reviewed baseline as part of the change
(TDD-style visual acceptance):

```bash
pnpm -w exec playwright test --project=visual <comp-dir> --update-snapshots
# review the written PNGs, then commit them with the change
```

The `button.refraction` acceptance baselines were regenerated against the
current lab harness when the gate was hardened.
