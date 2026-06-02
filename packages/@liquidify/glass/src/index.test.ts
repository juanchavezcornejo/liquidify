import { describe, expect, it } from "vitest"
import * as glass from "./index"

describe("@liquidify/glass entry surface", () => {
  it("re-exports the engine components, hook, and negotiator", () => {
    expect(typeof glass.GlassRoot).toBe("function")
    expect(typeof glass.GlassPrimitive).toBe("function")
    expect(typeof glass.useGlass).toBe("function")
    expect(typeof glass.useGlassContext).toBe("function")
    expect(typeof glass.detectCapabilities).toBe("function")
    expect(typeof glass.negotiateTier).toBe("function")
    expect(typeof glass.GlassRefractionFilter).toBe("function")
  })

  it("re-exports the layer registry and filter id", () => {
    expect(glass.glassLayers.map((l) => l.level)).toEqual([1, 2, 3, 4])
    // LQ-425 — L1_FILTER_ID is now the default cheap filter (regular × low);
    // the legacy `lq-glass-refraction` literal expanded into six material × perf
    // ids and the default alias points at the SSR-safe option.
    expect(glass.L1_FILTER_ID).toBe("lq-glass-refraction-regular-low")
    expect(glass.CINEMATIC_FLAG_DEFAULT).toBe(false)
    expect(typeof glass.l1Refraction).toBe("object")
    expect(typeof glass.l2Backdrop).toBe("object")
    expect(typeof glass.l3Gradient).toBe("object")
    expect(typeof glass.l4Cinematic).toBe("object")
    expect(glass.l1RefractionParams.scale).toBeGreaterThan(0)
  })
})
