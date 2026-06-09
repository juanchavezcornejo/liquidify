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

  it("re-exports the standard-tier layer registry and filter id factory", () => {
    // The vars-emitting layers are L1→L3; the cinematic L4 refraction renders
    // through the L4Canvas WebGL component, not as a layer in this tuple.
    expect(glass.glassLayers.map((l) => l.level)).toEqual([1, 2, 3])
    expect(glass.filterIdFor("regular", "low")).toBe("lq-glass-refraction-regular-low")
    expect(glass.CINEMATIC_FLAG_DEFAULT).toBe(false)
    expect(typeof glass.l1Refraction).toBe("object")
    expect(typeof glass.l2Backdrop).toBe("object")
    expect(typeof glass.l3Gradient).toBe("object")
  })
})
