import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { GlassMaterial } from "./l1-svg-filter"
import {
  filterIdFor,
  GLASS_MATERIALS,
  GlassRefractionFilter,
  L1_FILTER_ID,
  l1Refraction,
  l1RefractionParams,
} from "./l1-svg-filter"

describe("L1 SVG filter layer", () => {
  it("is the SSR-safe standard-tier level-1 layer", () => {
    expect(l1Refraction.level).toBe(1)
    expect(l1Refraction.tier).toBe("standard")
    expect(l1Refraction.ssrSafe).toBe(true)
  })

  it("references the shared filter by id, not a raw value", () => {
    expect(l1Refraction.vars()["--lq-glass-filter"]).toBe(`url(#${L1_FILTER_ID})`)
  })

  it("renders feTurbulence and feDisplacementMap inside the filter", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const filter = container.querySelector(`filter#${L1_FILTER_ID}`)
    expect(filter).not.toBeNull()
    expect(filter?.querySelector("feTurbulence")).not.toBeNull()
    expect(filter?.querySelector("feDisplacementMap")).not.toBeNull()
  })

  it("feeds the turbulence result into the displacement map", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const turbulence = container.querySelector("feTurbulence")
    const displacement = container.querySelector("feDisplacementMap")
    expect(turbulence?.getAttribute("result")).toBe("lq-glass-noise")
    expect(displacement?.getAttribute("in2")).toBe("lq-glass-noise")
    expect(displacement?.getAttribute("scale")).toBe(String(l1RefractionParams.scale))
  })
})

describe("GlassMaterial extended tiers", () => {
  const ALL_TIERS = ["ultrathin", "thin", "regular", "thick", "chrome", "medium", "ultrathick"] as const

  it("GLASS_MATERIALS includes all 7 cross-platform tiers", () => {
    for (const tier of ALL_TIERS) {
      expect(GLASS_MATERIALS).toContain(tier)
    }
  })

  it("filterIdFor produces a valid id for all 7 tiers × 2 perf modes", () => {
    for (const tier of ALL_TIERS) {
      for (const perf of ["low", "high"] as const) {
        const id = filterIdFor(tier as GlassMaterial, perf)
        expect(id).toMatch(/^lq-glass-refraction-[a-z]+-[a-z]+$/)
      }
    }
  })

  it("GlassRefractionFilter renders 14 filter elements (7 tiers × 2 perf)", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const filters = container.querySelectorAll("filter")
    expect(filters.length).toBe(14)
  })
})
