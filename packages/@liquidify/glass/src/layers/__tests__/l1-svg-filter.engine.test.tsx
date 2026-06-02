/**
 * LQ-425 — Engine-fidelity contract for the L1 refraction filter.
 *
 * The pre-LQ-425 filter was a single static `<filter id="lq-glass-refraction">`
 * with hard-coded baseFrequency / numOctaves / scale. LQ-425 expands that into
 * six material × perf filters whose attrs derive from `--lq-glass-engine-*`
 * tokens, and adds an edge-lensing subgraph that only activates in `perf=high`.
 *
 * The legacy `l1-svg-filter.test.tsx` still passes (the new `regular-low`
 * filter keeps the legacy id alias and still contains feTurbulence +
 * feDisplacementMap); this file pins the additional engine-fidelity contract.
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
  it("mounts six material × perf filters under the host", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      for (const perf of GLASS_PERF_MODES) {
        const id = filterIdFor(material, perf)
        expect(container.querySelector(`filter#${id}`), `expected filter#${id}`).not.toBeNull()
      }
    }
    expect(container.querySelectorAll("filter")).toHaveLength(GLASS_MATERIALS.length * GLASS_PERF_MODES.length)
  })

  it("derives numeric SVG attrs (not var()) on every filter", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      for (const perf of GLASS_PERF_MODES) {
        const filter = container.querySelector(`filter#${filterIdFor(material, perf)}`)
        const turb = filter?.querySelector("feTurbulence")
        const disp = filter?.querySelector("feDisplacementMap")
        const baseFreq = turb?.getAttribute("baseFrequency") ?? ""
        const octaves = turb?.getAttribute("numOctaves") ?? ""
        const scale = disp?.getAttribute("scale") ?? ""
        // Numeric — no `var(--…)` ever (SVG filter primitives do not accept it).
        expect(baseFreq).toMatch(/^[\d.]+$/)
        expect(octaves).toMatch(/^\d+$/)
        expect(scale).toMatch(/^[\d.]+$/)
        expect(Number.parseFloat(baseFreq)).toBeGreaterThan(0)
        expect(Number.parseFloat(scale)).toBeGreaterThan(0)
      }
    }
  })

  it("clamps numOctaves to 1 in perf=low filters", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      const filter = container.querySelector(`filter#${filterIdFor(material, "low")}`)
      const turb = filter?.querySelector("feTurbulence")
      expect(turb?.getAttribute("numOctaves")).toBe("1")
    }
  })

  it("perf=high filters carry the edge-lensing subgraph (feImage + feComposite)", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      const filter = container.querySelector(`filter#${filterIdFor(material, "high")}`)
      expect(filter?.querySelector("feImage"), `${material} high should mount feImage`).not.toBeNull()
      expect(filter?.querySelector("feComposite"), `${material} high should mount feComposite`).not.toBeNull()
    }
  })

  it("perf=low filters omit the edge-lensing subgraph", () => {
    const { container } = renderHost()
    for (const material of GLASS_MATERIALS) {
      const filter = container.querySelector(`filter#${filterIdFor(material, "low")}`)
      expect(filter?.querySelector("feImage")).toBeNull()
      expect(filter?.querySelector("feComposite")).toBeNull()
    }
  })

  it("scale rises monotonically chrome → regular → thick within a perf tier", () => {
    const { container } = renderHost()
    const scaleFor = (material: (typeof GLASS_MATERIALS)[number], perf: "low" | "high") =>
      Number.parseFloat(
        container
          .querySelector(`filter#${filterIdFor(material, perf)}`)
          ?.querySelector("feDisplacementMap")
          ?.getAttribute("scale") ?? "0",
      )
    for (const perf of GLASS_PERF_MODES) {
      const chrome = scaleFor("chrome", perf)
      const regular = scaleFor("regular", perf)
      const thick = scaleFor("thick", perf)
      expect(chrome).toBeLessThan(regular)
      expect(regular).toBeLessThan(thick)
    }
  })
})
