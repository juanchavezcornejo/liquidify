# Glass fidelity rubric

How to score the engine against real Apple Liquid Glass. Used with the
`Lab/Panels` Storybook page (panels-only material × platform × scheme matrix
over every Lab background) and the autonomous Playwright vision-grading loop
(`docs/fidelity-scoreboard.json`). No Apple reference PNGs ship in this repo, so
each dimension is **vision-graded 1–10** against knowledge of Apple Liquid Glass —
per material, per platform, per browser (Chromium + WebKit). (Drop real captures
into `apps/playground/src/lab/fidelity/refs/<platform>/<material>.png` to grade by
measured pixel-delta instead; until then the grade is the eyeball delta.)

### The grade measures one thing: delta from Apple's ACTUAL material

The score is *how close the surface is to what Apple actually renders on that
platform* — not how "glassy", transparent, or pretty it looks in the abstract.
This distinction is load-bearing and was previously gotten wrong:

- Apple's **regular** tier is a near-opaque frost (heavy blur + semi-opaque
  white fill). A pane that reproduces that opacity **matches Apple → 9–10**. It
  is NOT docked for "muting the backdrop" or "not looking like clear glass" —
  that muting is the correct material behaviour.
- Reproducing Apple's restraint scores high. Apple's chromatic aberration is
  sub-pixel; a faithful subtle fringe is **9–10**, a vivid rainbow is a FAILURE.
  Apple's edge specular is a thin crisp hairline; a soft glow is the deviation.
- "Glassier / more transparent / more saturated / more fringe than Apple" is a
  REGRESSION, not a high score. Overshooting the real material loses points the
  same as undershooting it.

Do not change tokens to chase a number — the tokens are the Apple spec. A low
score means the *render* deviates from Apple (a real bug to fix); it never means
"make the glass thinner so it photographs better".

Target: **≥ 9 / 10 on every gradeable dimension, in both browsers**, before the
engine is considered converged (the panels-fidelity push bar; supersedes the
ADR-0006 ≥8 bar).

## Why both browsers

`backdrop-filter: url(#svgfilter)` paints **only in Chromium**; WebKit retains
the computed `url()` but does not paint SVG filters in `backdrop-filter`, so the
L1 refraction warp never renders on Safari (frost + tint + rim do). Refraction
parity across browsers therefore comes from **L4 WebGL** (a fragment shader on a
canvas we own), with L1–L3 as the silent fallback. A dimension that depends on
refraction is graded in *both* projects; a knob only converges when both pass.

## Dimensions

Score each **1–10** by delta from Apple's actual render (1 = absent/wrong,
5 = present but clearly off, 9 = matches Apple closely, 10 = indistinguishable).
Both *under*shooting and *over*shooting the real material lose points. No
weighting — the bar is per-dimension.

| #  | Dimension | What to look for | Refraction-dependent | Gradeable static |
|----|-----------|------------------|----------------------|------------------|
| 1  | **Refraction / lensing** | Straight backdrop edges behind the pane bow outward at the rim like a real lens; centre stays undistorted. The diagonal-stripes background is the strongest tell. | yes (L4 both / L1 Chromium) | yes |
| 2  | **Blur depth** | Backdrop blur reads at the platform radius (iOS heavier than macOS) without washing tint to grey. | no | yes |
| 3  | **Edge specular** | Thin bright highlight tracing the rim; crisp, not a fuzzy glow. | no | yes |
| 4  | **Saturation** | Colours behind the glass are *boosted*, not muted — Apple over-saturates the backdrop. Graded best over the photo background. | no | yes |
| 5  | **Tint** | Correct light/dark fill; the pane reads as tinted glass, not a flat translucent rectangle. | no | yes |
| 6  | **Corner curvature** | Refraction + rim follow the actual border-radius (continuous/squircle corners), no square artefact at rounded corners. | partial | yes |
| 7  | **Adaptive shadow** | Elevation shadow grounds the pane against the backdrop; reads on light and dark. | no | yes |
| 8  | **Chromatic aberration** | Sub-pixel RGB split at the refracted rim — Apple's is **subtle**. A vivid rainbow fringe is a FAILURE, not a high score. Graded over color-stripes / photo. | yes | yes |
| 9  | **Pointer-tracked specular** | The specular highlight follows the pointer; spring-eased, not linear. | no | **pose only** |
| 10 | **Device-tilt parallax** | The highlight/refraction offset tracks device orientation (`deviceorientation`). | yes | **pose only** |
| 11 | **L4 cinematic WebGL** | The live WebGL refraction path renders identically in both browsers (the cross-browser parity contract). | yes | **static frame only** |

### Honest scoring caveats (do not chase ≥9 on these statically)

- **Dims 9 & 10 (motion):** cannot be graded ≥9 from static reduced-motion
  screenshots. Best achievable in-session = a **scripted frozen pose**
  (`?lightx=&lighty=`) proving the highlight goes where told. Score = pose
  correctness; flag in the scoreboard, do not block convergence on a vision ≥9.
- **Dim 11 (live WebGL):** graded as a static frame; live-scrolling refraction is
  out of scope (deterministic-screenshot requirement).
- **Dim 8 (chromatic):** anchor `chromatic-offset` LOW. The loop must not chase a
  rainbow — higher offset past sub-pixel is a regression.

## Dimension → knob map

The loop adjusts **one knob per iteration**. Each dimension maps to the token(s)
that move it:

| Dim | Knob(s) | Where |
|-----|---------|-------|
| 1 Refraction | `displacement-scale`, `edge-attenuation-radius` | `raw/<platform>/glass-engine.json` → L1 attrs + L4 `uDisplacementScale`/`uEdgeAttenuation` |
| 2 Blur depth | `backdropBlur` | `raw/<platform>/material.json` |
| 3 Edge specular | `--lq-shadow-glass-edge`, `specular-intensity` | shadow token + `uSpecularIntensity` |
| 4 Saturation | `saturate` | `raw/<platform>/glass-engine.json` → L2 |
| 5 Tint | material `fills` | `raw/<platform>/material.json` |
| 6 Corner curvature | squircle exponent, `--lq-glass-corner-radius` | L4 SDF + glass.css |
| 7 Adaptive shadow | glass elevation tokens | tokens |
| 8 Chromatic | `chromatic-offset` | `raw/<platform>/glass-engine.json` → L4 `uChromaticOffset` |
| 9 Pointer specular | `light-x`/`light-y` (scripted) | `uLight` |
| 10 Device tilt | `light-x`/`light-y` (scripted) | `uLight` |
| 11 L4 composite | shader composite weights, `fresnel-power` | L4 `uFresnelPower` + shader |

## How to grade (per loop iteration)

1. Render the `Lab/Panels` page; capture **every background** (checker,
   color-stripes, diagonal-stripes, photo, gradient, text) × platform × scheme
   × `l4` in both Playwright projects (`visual` Chromium, `visual-webkit` Safari).
2. For each material, score each of the 11 dimensions 1–10 per browser. A
   dimension's score is the **worst across backgrounds** — a knob cannot pass by
   looking good on one backdrop and bad on another.
3. Adjust **one** knob toward the lowest-scoring dimension. Regenerate codegen if
   a JSON token changed. Accept golden changes with `vitest -u` only when the
   change is intentional.
4. Append the iteration to `docs/fidelity-scoreboard.json`.

### Anti-oscillation rules (vision is noisy — mandatory)

- One knob per iteration.
- **Hysteresis:** revert a change only on a ≥2-point drop.
- **Ratchet:** do not lower a knob that already reached ≥9 unless another
  dimension drops ≥2 because of it.
- **Already-tried bisection:** the scoreboard records tried values; bisect, never
  revisit a known value.
- **Freeze:** after 3 flat iterations on a dimension, freeze it and move on.
- **Stop:** all gradeable dimensions ≥9 in both browsers, or **cap 12 iterations**
  (report stalled dims).

## Relationship to the automated tiers

The rubric grades *how close to Apple*. The automated tiers
(`docs/visual-testing.md`) grade *did it change* — Tier-1 goldens
(`glass-surface-vars`, `glass-filter-tree`) and Tier-2 per-axis baselines catch
regressions surgically. A rubric score only needs revisiting when an intentional
engine change accepts new baselines. Reverting one converged knob must fail a
golden or a lab baseline (the LQ-508 regression-proof check).
