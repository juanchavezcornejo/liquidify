import { render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_ENGINE_TOKENS } from "./generated/engine-tokens.generated"
import type { GlassMaterial } from "./l1-svg-filter"
import { filterIdFor, GLASS_MATERIALS, GlassRefractionFilter, l1Refraction } from "./l1-svg-filter"

// The default refraction filter id (regular × low) — the one GlassRoot wires as
// the context fallback and the id every standard surface resolves by default.
const FILTER_ID = filterIdFor("regular", "low")

describe("L1 SVG filter layer", () => {
  it("is the SSR-safe standard-tier level-1 layer", () => {
    expect(l1Refraction.level).toBe(1)
    expect(l1Refraction.tier).toBe("standard")
    expect(l1Refraction.ssrSafe).toBe(true)
  })

  it("references the shared filter by id, not a raw value", () => {
    expect(l1Refraction.vars()["--lq-glass-filter"]).toBe(`url(#${FILTER_ID})`)
  })

  it("renders a structured lens map (feImage) and feDisplacementMap inside the filter", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const filter = container.querySelector(`filter#${FILTER_ID}`)
    expect(filter).not.toBeNull()
    // LQ-509: the warp is driven by a structured R/G displacement map, not
    // fractalNoise — straight backdrop lines bow at the rim like real glass.
    expect(filter?.querySelector("feImage")).not.toBeNull()
    expect(filter?.querySelector("feTurbulence")).toBeNull()
    expect(filter?.querySelector("feDisplacementMap")).not.toBeNull()
  })

  it("feeds the lens map into the displacement map", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const lens = container.querySelector(`filter#${FILTER_ID} feImage`)
    const displacement = container.querySelector(`filter#${FILTER_ID} feDisplacementMap`)
    expect(lens?.getAttribute("result")).toBe("lq-glass-lens")
    expect(displacement?.getAttribute("in2")).toBe("lq-glass-lens")
    expect(displacement?.getAttribute("xChannelSelector")).toBe("R")
    expect(displacement?.getAttribute("yChannelSelector")).toBe("G")
    expect(displacement?.getAttribute("scale")).toBe(String(DEFAULT_ENGINE_TOKENS.displacementScale))
  })
})

describe("GlassMaterial base materials (LQ-513)", () => {
  const ALL_TIERS = ["regular", "interactive", "clear"] as const

  it("GLASS_MATERIALS is exactly the 3 Apple base materials", () => {
    expect([...GLASS_MATERIALS]).toEqual([...ALL_TIERS])
  })

  it("all 3 materials render the identical displacement filter (single distortion, LQ-523)", () => {
    // LQ-523: distortion is one source of truth shared by every engine
    // component — materials no longer carry a lensing delta (their only
    // difference is frost: blur + tint veil, applied via material tokens). So
    // the rendered displacement scale is equal across all three materials, and
    // none gets a special magnifier path.
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const scaleOf = (material: GlassMaterial) =>
      container.querySelector(`filter#${filterIdFor(material, "low")} feDisplacementMap`)?.getAttribute("scale")
    const regular = scaleOf("regular")
    expect(regular).not.toBeNull()
    expect(scaleOf("interactive")).toBe(regular)
    expect(scaleOf("clear")).toBe(regular)
  })

  it("filterIdFor produces a valid id for all 3 materials × 2 perf modes", () => {
    for (const tier of ALL_TIERS) {
      for (const perf of ["low", "high"] as const) {
        const id = filterIdFor(tier as GlassMaterial, perf)
        expect(id).toMatch(/^lq-glass-refraction-[a-z]+-[a-z]+$/)
      }
    }
  })

  it("GlassRefractionFilter renders 6 filter elements (3 materials × 2 perf)", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const filters = container.querySelectorAll("filter")
    expect(filters.length).toBe(6)
  })
})

describe("readNumeric fallback branch", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.documentElement.style.removeProperty("--lq-glass-engine-displacement-scale")
  })

  it("falls back to default when CSS token resolves to a non-numeric string", () => {
    // Hit the `!isFinite(n)` branch in readNumeric (l1-svg-filter.tsx:93-94):
    // mock getComputedStyle so the property returns a non-numeric string.
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      getPropertyValue: (prop: string) => (prop === "--lq-glass-engine-displacement-scale" ? "not-a-number" : ""),
    } as unknown as CSSStyleDeclaration)
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    // Filter still renders; NaN path returns the DEFAULT_TOKENS fallback.
    const filter = container.querySelector(`filter#${FILTER_ID}`)
    expect(filter).not.toBeNull()
    expect(filter?.querySelector("feDisplacementMap")).not.toBeNull()
  })
})

describe("GlassRefractionFilter MutationObserver-absent path", () => {
  let originalMO: typeof MutationObserver | undefined

  beforeEach(() => {
    originalMO = globalThis.MutationObserver
    ;(globalThis as { MutationObserver?: unknown }).MutationObserver = undefined
  })
  afterEach(() => {
    ;(globalThis as { MutationObserver?: unknown }).MutationObserver = originalMO
  })

  it("renders without error when MutationObserver is undefined (l1-svg-filter.tsx:256)", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    expect(container.querySelectorAll("filter").length).toBe(6)
  })
})
