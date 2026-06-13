/**
 * LQ-425/LQ-509 — Engine-fidelity contract for the L1 refraction filter.
 *
 * The pre-LQ-425 filter was a single static `<filter id="lq-glass-refraction">`
 * with hard-coded attrs. LQ-425 expanded that into token-driven filters
 * whose attrs derive from `--lq-glass-engine-*` tokens, with an edge-lensing
 * subgraph that only activates in `perf=high`. LQ-509 replaced the fractalNoise
 * warp with a **structured lens displacement map** (a `feImage` data-URI whose
 * R/G ramps bow the backdrop at the rim) feeding `feDisplacementMap`; this file
 * pins that contract.
 */
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GLASS_SHAPES } from "../../shape"
import { filterIdFor, GLASS_PERF_MODES, GlassRefractionFilter } from "../l1-svg-filter"

const renderHost = () =>
  render(
    <svg aria-hidden="true">
      <defs>
        <GlassRefractionFilter />
      </defs>
    </svg>,
  )

describe("LQ-425 · L1 filter engine fidelity", () => {
  it("mounts one filter per shape × perf under the host (§24.9)", () => {
    const { container } = renderHost()
    for (const shape of GLASS_SHAPES) {
      for (const perf of GLASS_PERF_MODES) {
        const id = filterIdFor(shape, perf)
        expect(container.querySelector(`filter#${id}`), `expected filter#${id}`).not.toBeNull()
      }
    }
    expect(container.querySelectorAll("filter")).toHaveLength(GLASS_SHAPES.length * GLASS_PERF_MODES.length)
  })

  it("drives displacement from a structured lens map with a numeric scale (not var())", () => {
    const { container } = renderHost()
    for (const shape of GLASS_SHAPES) {
      for (const perf of GLASS_PERF_MODES) {
        const filter = container.querySelector(`filter#${filterIdFor(shape, perf)}`)
        // LQ-509: no fractalNoise — the warp is a structured R/G lens map.
        expect(filter?.querySelector("feTurbulence")).toBeNull()
        const lens = filter?.querySelector("feImage")
        const disp = filter?.querySelector("feDisplacementMap")
        // The lens map is an inline data-URI, never a var(--…) reference.
        expect(lens?.getAttribute("href") ?? "").toMatch(/^data:image\/svg\+xml/)
        expect(disp?.getAttribute("in2")).toBe("lq-glass-lens")
        const scale = disp?.getAttribute("scale") ?? ""
        // Numeric — no `var(--…)` ever (SVG filter primitives do not accept it).
        expect(scale).toMatch(/^[\d.]+$/)
        expect(Number.parseFloat(scale)).toBeGreaterThan(0)
      }
    }
  })

  it("every perf=high shape carries the edge-lensing subgraph (edge mask + feComposite)", () => {
    const { container } = renderHost()
    // LQ-523: distortion is a single source of truth — no material delta, so
    // the rim-halo edge-mask subgraph mounts for every SHAPE at perf=high.
    // LQ-524: the frost blur and corner highlight are NOT in the filter —
    // frost is CSS, the corner light is a CSS ::after — so the filter is
    // lens + edge halo only.
    for (const shape of GLASS_SHAPES) {
      const filter = container.querySelector(`filter#${filterIdFor(shape, "high")}`)
      // high mounts two feImage nodes: the lens map and the edge alpha mask.
      expect(filter?.querySelectorAll("feImage").length, `${shape} high: lens + edge mask`).toBe(2)
      expect(filter?.querySelector("feComposite"), `${shape} high should mount feComposite`).not.toBeNull()
      // No frost blur in the filter; the additive rim halo is a single feMerge.
      expect(filter?.querySelector("feGaussianBlur"), `${shape} high must not blur in the filter`).toBeNull()
      expect(filter?.querySelectorAll("feMerge").length, `${shape} high: one rim merge`).toBe(1)
    }
  })

  it("perf=low filters carry the lens map but omit the edge-lensing subgraph", () => {
    const { container } = renderHost()
    for (const shape of GLASS_SHAPES) {
      const filter = container.querySelector(`filter#${filterIdFor(shape, "low")}`)
      // The structured lens map is present (the warp itself), but the edge mask
      // + composite/merge that localise it to the rim are high-only. No blur in
      // the filter (frost is CSS).
      expect(filter?.querySelectorAll("feImage").length).toBe(1)
      expect(filter?.querySelector("feGaussianBlur")).toBeNull()
      expect(filter?.querySelector("feComposite")).toBeNull()
      expect(filter?.querySelector("feMerge")).toBeNull()
    }
  })

  it("the lens differs per SHAPE, never per material (§24.9 + LQ-523)", () => {
    const { container } = renderHost()
    const markupFor = (shape: (typeof GLASS_SHAPES)[number], perf: "low" | "high") =>
      container.querySelector(`filter#${filterIdFor(shape, perf)}`)?.innerHTML ?? ""
    // LQ-523 still holds — materials carry no lensing axis at all now (their
    // only delta is frost, applied as CSS). The shape IS the lens axis: each
    // silhouette gets its own warp band.
    for (const perf of GLASS_PERF_MODES) {
      const rect = markupFor("rect", perf)
      expect(rect).not.toBe("")
      expect(markupFor("pill", perf)).not.toBe(rect)
      expect(markupFor("circle", perf)).toBe(markupFor("pill", perf))
    }
  })
})
