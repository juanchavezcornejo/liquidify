import { describe, expect, it } from "vitest"
import { catalog } from "./index"

describe("generated component catalog", () => {
  it("publishes the expected package and component inventory", () => {
    expect(catalog.schemaVersion).toBe(1)
    expect(catalog.packages.map((item) => item.name)).toEqual([
      "@liquidify/glass",
      "@liquidify/motion",
      "@liquidify/react",
      "@liquidify/tokens",
    ])
    expect(catalog.components).toHaveLength(35)
  })

  it("keeps component and variant routes unique", () => {
    const componentSlugs = catalog.components.map((item) => item.slug)
    const variantSlugs = catalog.components.flatMap((item) => item.variantPages.map((variant) => variant.slug))
    const allRoutes = [...componentSlugs, ...variantSlugs]

    expect(new Set(componentSlugs).size).toBe(componentSlugs.length)
    expect(new Set(allRoutes).size).toBe(allRoutes.length)
    expect(variantSlugs).toEqual(expect.arrayContaining(["picker-radio-group", "toggle-checkbox"]))
  })

  it("contains only public maturity states", () => {
    expect(catalog.components.every((item) => item.maturity === "stable" || item.maturity === "experimental")).toBe(true)
    expect(catalog.components.some((item) => item.maturity === "stable")).toBe(true)
    expect(catalog.components.some((item) => item.maturity === "experimental")).toBe(true)
  })
})
