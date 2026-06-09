/**
 * LQ-425/LQ-509 — Engine-fidelity contract for the L1 refraction filter.
 *
 * The pre-LQ-425 filter was a single static `<filter id="lq-glass-refraction">`
 * with hard-coded attrs. LQ-425 expanded that into 6 material × perf filters
 * whose attrs derive from `--lq-glass-engine-*` tokens, with an edge-lensing
 * subgraph that only activates in `perf=high`. LQ-509 replaced the fractalNoise
 * warp with a **structured lens displacement map** (a `feImage` data-URI whose
 * R/G ramps bow the backdrop at the rim) feeding `feDisplacementMap`; this file
 * pins that contract.
 */
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { filterIdFor, GLASS_MATERIALS, GLASS_PERF_MODES, GlassRefractionFilter } from "../l1-svg-filter"

const renderHost = () =>
  render(
    <svg aria-hidden="true">
      <defs>
        <GlassRefractionFilter />
      </defs>
    </svg>,
  )

describe("LQ-425 · L1 filter engine fidelity", () => {
  it("mounts 6 material × perf filters under the host", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      for (const perf of GLASS_PERF_MODES) {
        const id = filterIdFor(material, perf)
        expect(container.querySelector(`filter#${id}`), `expected filter#${id}`).not.toBeNull()
      }
    }
    expect(container.querySelectorAll("filter")).toHaveLength(GLASS_MATERIALS.length * GLASS_PERF_MODES.length)
  })

  it("drives displacement from a structured lens map with a numeric scale (not var())", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      for (const perf of GLASS_PERF_MODES) {
        const filter = container.querySelector(`filter#${filterIdFor(material, perf)}`)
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

  it("every perf=high material carries the edge-lensing subgraph (edge mask + feComposite)", () => {
    const { container } = renderHost()
    // LQ-523: distortion is a single source of truth — no material gets a
    // special path, so the rim-halo edge-mask subgraph mounts for ALL materials
    // at perf=high (clear is no longer a full-frame magnifier). LQ-524: the
    // frost blur and corner highlight are NOT in the filter — frost is CSS, the
    // corner light is a CSS ::after — so the filter is lens + edge halo only.
    for (const material of GLASS_MATERIALS) {
      const filter = container.querySelector(`filter#${filterIdFor(material, "high")}`)
      // high mounts two feImage nodes: the lens map and the edge alpha mask.
      expect(filter?.querySelectorAll("feImage").length, `${material} high: lens + edge mask`).toBe(2)
      expect(filter?.querySelector("feComposite"), `${material} high should mount feComposite`).not.toBeNull()
      // No frost blur in the filter; the additive rim halo is a single feMerge.
      expect(filter?.querySelector("feGaussianBlur"), `${material} high must not blur in the filter`).toBeNull()
      expect(filter?.querySelectorAll("feMerge").length, `${material} high: one rim merge`).toBe(1)
    }
  })

  it("perf=low filters carry the lens map but omit the edge-lensing subgraph", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      const filter = container.querySelector(`filter#${filterIdFor(material, "low")}`)
      // The structured lens map is present (the warp itself), but the edge mask
      // + composite/merge that localise it to the rim are high-only. No blur in
      // the filter (frost is CSS).
      expect(filter?.querySelectorAll("feImage").length).toBe(1)
      expect(filter?.querySelector("feGaussianBlur")).toBeNull()
      expect(filter?.querySelector("feComposite")).toBeNull()
      expect(filter?.querySelector("feMerge")).toBeNull()
    }
  })

  it("all materials render the identical displacement filter (single distortion, LQ-523)", () => {
    const { container } = renderHost()
    const markupFor = (material: (typeof GLASS_MATERIALS)[number], perf: "low" | "high") =>
      container.querySelector(`filter#${filterIdFor(material, perf)}`)?.innerHTML ?? ""
    // LQ-523: one distortion, reused by every engine component — materials carry
    // no lensing delta (their only difference is frost — CSS blur + tint veil),
    // so the entire filter subtree is byte-identical across all three materials.
    for (const perf of GLASS_PERF_MODES) {
      const regular = markupFor("regular", perf)
      expect(regular).not.toBe("")
      expect(markupFor("interactive", perf)).toBe(regular)
      expect(markupFor("clear", perf)).toBe(regular)
    }
  })
})
