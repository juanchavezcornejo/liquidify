import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GLASS_SHAPES } from "../shape"
import { filterIdFor, GLASS_PERF_MODES, GlassRefractionFilter } from "./l1-svg-filter"

/**
 * Tier-1 parameter golden — the L1 refraction filter graph (the visual-fidelity
 * lifecycle plan, Tier 1).
 *
 * The shape × perf filters are a pure function of the
 * engine tokens (`displacementScale`, `edgeAttenuationRadius`) and the
 * per-material multipliers. In jsdom the engine custom properties are absent, so
 * `readEngineTokens()` resolves the SSR `DEFAULT_TOKENS` baseline — fully
 * deterministic. That lets the entire warp be pinned as text:
 *
 *   - the per-filter displacement `scale` map localizes a multiplier or
 *     `displacementScale` change to exactly the filters it touches;
 *   - the lens / edge-mask data-URIs localize an `edgeAttenuationRadius` change
 *     to the gradient stops, not a screenshot;
 *   - the primitive structure localizes a graph edit (low vs high subgraph).
 *
 * Retune a token → the relevant block diffs in the `.snap`, reviewed and
 * accepted with `vitest -u`. No pixel cascade. Bare numeric scales and
 * colour-keyword data-URIs keep the snapshot ADR-0003-clean.
 */
describe("L1 refraction filter tree · Tier-1 golden", () => {
  const renderFilters = () =>
    render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )

  it("pins the displacement scale for every shape × perf", () => {
    const { container } = renderFilters()
    const scales = Object.fromEntries(
      GLASS_SHAPES.flatMap((shape) =>
        GLASS_PERF_MODES.map((perf) => {
          const id = filterIdFor(shape, perf)
          const scale = container.querySelector(`filter#${id} feDisplacementMap`)?.getAttribute("scale")
          return [id, scale] as const
        }),
      ),
    )
    expect(scales).toMatchSnapshot()
  })

  it("pins the lens + edge-mask data-URIs (edge-attenuation geometry)", () => {
    const { container } = renderFilters()
    // Data-URIs are generated per shape (§24.9); pin the rect pair from the
    // high-perf filter (which carries both the lens feImage and the edge-mask
    // feImage) — the other shapes vary only in ring radius, separately covered
    // by the shape module's unit tests.
    const id = filterIdFor("rect", "high")
    const images = container.querySelectorAll(`filter#${id} feImage`)
    const uris = Object.fromEntries(
      Array.from(images).map((img) => [img.getAttribute("result") ?? "(no result)", img.getAttribute("href")]),
    )
    expect(uris).toMatchSnapshot()
  })

  it("pins the primitive graph for the low and high perf paths", () => {
    const { container } = renderFilters()
    // Structure only — strip the (separately pinned) data-URIs to keep this
    // snapshot focused on the filter-primitive topology, so a graph edit is
    // legible without the long href strings drowning the diff.
    const structureOf = (shape: "rect", perf: "low" | "high") => {
      const filter = container.querySelector(`filter#${filterIdFor(shape, perf)}`)
      return Array.from(filter?.children ?? []).map((node) => ({
        tag: node.tagName,
        in: node.getAttribute("in"),
        in2: node.getAttribute("in2"),
        result: node.getAttribute("result"),
        operator: node.getAttribute("operator"),
      }))
    }
    expect({
      low: structureOf("rect", "low"),
      high: structureOf("rect", "high"),
    }).toMatchSnapshot()
  })
})
