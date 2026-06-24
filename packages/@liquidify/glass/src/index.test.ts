import { describe, expect, it } from "vitest"
import * as glass from "./index"

describe("@liquidify/glass entry surface", () => {
  it("re-exports the engine components and hook", () => {
    expect(typeof glass.Material).toBe("function")
    expect(typeof glass.Backdrop).toBe("function")
    expect(typeof glass.GlassPrimitive).toBe("function")
    expect(typeof glass.useGlass).toBe("function")
    expect(typeof glass.useMaterialContext).toBe("function")
    expect(typeof glass.useBackdropContext).toBe("function")
    expect(typeof glass.GlassRefractionFilter).toBe("function")
    expect(typeof glass.LiquidTokenProvider).toBe("function")
    expect(typeof glass.useLiquidTokenContext).toBe("function")
  })

  it("re-exports the layer registry and filter id factory", () => {
    expect(glass.glassLayers.map((l) => l.level)).toEqual([1, 2, 3])
    expect(glass.filterIdFor("rect", "low")).toBe("lq-glass-refraction-rect-low")
    expect(typeof glass.l1Refraction).toBe("object")
    expect(typeof glass.l2Backdrop).toBe("object")
    expect(typeof glass.l3Gradient).toBe("object")
  })

  it("exports no tier, probe, or GPU-pass surface (ADR-0009)", () => {
    const names = Object.keys(glass)
    expect(names.some((n) => n.toLowerCase().includes("tier"))).toBe(false)
    expect(names.some((n) => n.toLowerCase().includes("capabilit"))).toBe(false)
    expect(names.some((n) => n.toLowerCase().includes("canvas"))).toBe(false)
  })
})
