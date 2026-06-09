import { describe, expect, it } from "vitest"
import { glassLayers } from "./layers"

/**
 * Tier-1 parameter golden — the deterministic CSS-custom-property contract
 * every glass surface receives (the visual-fidelity lifecycle plan, Tier 1).
 *
 * The whole point: L1–L3 output is a pure function of the layer `.vars()`
 * builders, so it can be locked as *text*. When a token is retuned, exactly the
 * affected block in the `.snap` diffs — a reviewable, self-naming change in the
 * PR — instead of a cascade of unreadable pixel baselines. Update with
 * `vitest -u` once the diff is confirmed intentional.
 *
 * This mirrors `glass-css.test.ts` (which proves every emitted var has a
 * `glass.css` consumer) from the other side: it pins the *values* the builders
 * emit, so a silent edit to a layer builder can never slip through unreviewed.
 *
 * No raw px / literal colour enters the snapshot (ADR-0003): every value here is
 * a `var(...)` / `url(...)` reference or a bare unitless scalar.
 */
describe("glass surface vars · Tier-1 golden", () => {
  it("pins each layer builder's emitted custom properties", () => {
    const byLayer = Object.fromEntries(glassLayers.map((layer) => [layer.id, layer.vars()]))
    expect(byLayer).toMatchSnapshot()
  })

  it("pins the composed standard-surface custom properties (what useGlass spreads)", () => {
    // Mirror the exact composition `useGlass`'s STANDARD_SURFACE_VARS performs:
    // merge every layer's vars in composite order, dropping layers whose only
    // contribution is a `url(...)` (L1's filter id stays a glass.css concern and
    // is excluded from the inline style per ADR-0004). Keeping this in lockstep
    // here means the golden tracks what a real surface actually carries.
    const composed = Object.assign(
      {},
      ...glassLayers
        .map((layer) => layer.vars())
        .filter((vars) => {
          const values = Object.values(vars)
          return values.length > 0 && !values.some((value) => value.startsWith("url("))
        }),
    )
    expect(composed).toMatchSnapshot()
  })
})
