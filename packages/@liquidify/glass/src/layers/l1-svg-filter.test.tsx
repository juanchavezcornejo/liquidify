import { render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GLASS_SHAPES, type GlassShape } from "../shape"
import { DEFAULT_ENGINE_TOKENS } from "./generated/engine-tokens.generated"
import { filterIdFor, GLASS_MATERIALS, GlassRefractionFilter, l1Refraction } from "./l1-svg-filter"

// The default refraction filter id (rect × low) — the one Material wires as
// the context fallback and the id every standard surface resolves by default.
const FILTER_ID = filterIdFor("rect", "low")

describe("L1 SVG filter layer", () => {
  it("is the SSR-safe level-1 layer", () => {
    expect(l1Refraction.level).toBe(1)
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

describe("material scale + shape filter axis (LQ-513/LQ-518)", () => {
  it("GLASS_MATERIALS is exactly the frosted/regular/clear scale (D6)", () => {
    expect([...GLASS_MATERIALS]).toEqual(["frosted", "regular", "clear"])
  })

  it("every shape renders the same displacement scale (distortion is one source of truth)", () => {
    // LQ-523 generalised: the warp STRENGTH is one token for the whole engine;
    // shapes differ only in where the band sits, never in how hard it bends.
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    const scaleOf = (shape: GlassShape) =>
      container.querySelector(`filter#${filterIdFor(shape, "low")} feDisplacementMap`)?.getAttribute("scale")
    const rect = scaleOf("rect")
    expect(rect).not.toBeNull()
    for (const shape of GLASS_SHAPES) {
      expect(scaleOf(shape)).toBe(rect)
    }
  })

  it("filterIdFor produces a valid id for every shape × perf", () => {
    for (const shape of GLASS_SHAPES) {
      for (const perf of ["low", "high"] as const) {
        expect(filterIdFor(shape, perf)).toMatch(/^lq-glass-refraction-[a-z]+-[a-z]+$/)
      }
    }
  })

  it("GlassRefractionFilter renders one filter per shape × perf (§24.9)", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>,
    )
    expect(container.querySelectorAll("filter").length).toBe(GLASS_SHAPES.length * 2)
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
    expect(container.querySelectorAll("filter").length).toBe(GLASS_SHAPES.length * 2)
  })
})
