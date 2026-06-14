import { Backdrop, Material } from "@liquidify/glass"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { PanelsMatrix, parsePanelsParams } from "../PanelsMatrix"

/**
 * Panels-only fidelity page (panels-fidelity push). The matrix renders one glass
 * pane per material over the toolbar-selected Lab background; query params drive
 * the colour scheme and the backdrop. The engine is CSS/SVG only (ADR-0011) —
 * there is no GPU toggle.
 */
describe("parsePanelsParams", () => {
  it("defaults to diagonal backdrop, light scheme", () => {
    expect(parsePanelsParams("")).toEqual({
      bg: "diagonal",
      scheme: "light",
    })
  })

  it("reads the colour scheme, falling back to light", () => {
    expect(parsePanelsParams("?scheme=dark").scheme).toBe("dark")
    expect(parsePanelsParams("?scheme=light").scheme).toBe("light")
    expect(parsePanelsParams("?scheme=nope").scheme).toBe("light")
  })

  it("reads a valid backdrop and falls back to diagonal for unknown", () => {
    expect(parsePanelsParams("?bg=checker").bg).toBe("checker")
    expect(parsePanelsParams("?bg=nope").bg).toBe("diagonal")
  })
})

describe("PanelsMatrix", () => {
  const renderMatrix = (params?: Parameters<typeof PanelsMatrix>[0]) =>
    render(
      <Material>
        <Backdrop type="high">
          <PanelsMatrix {...params} />
        </Backdrop>
      </Material>,
    )

  const baseParams = {
    bg: "diagonal",
    scheme: "light",
  } as const

  it("renders the 6 Apple panel variants (3 bases × ± tint)", () => {
    const { container } = renderMatrix({ params: { ...baseParams } })
    const keys = [...container.querySelectorAll("[data-panel]")].map((el) => el.getAttribute("data-panel"))
    expect(keys).toEqual(["frosted", "frosted-tinted", "regular", "regular-tinted", "clear", "clear-tinted"])
  })

  it("marks exactly the tinted variants with data-tinted", () => {
    const { container } = renderMatrix({ params: { ...baseParams } })
    const tinted = [...container.querySelectorAll("[data-panel][data-tinted='true']")].map((el) =>
      el.getAttribute("data-panel"),
    )
    expect(tinted).toEqual(["frosted-tinted", "regular-tinted", "clear-tinted"])
  })

  it("reflects the scheme on the iPhone frame", () => {
    const { container } = renderMatrix({ params: { ...baseParams, scheme: "dark" } })
    expect(container.querySelector("[data-panels-matrix]")?.getAttribute("data-scheme")).toBe("dark")
  })

  it("mounts no canvas — the engine is CSS/SVG only (ADR-0011)", () => {
    const { container } = renderMatrix({ params: { ...baseParams } })
    expect(container.querySelector("canvas")).toBeNull()
  })

  it("reads params from the URL when none are passed", () => {
    const { container } = renderMatrix()
    expect(container.querySelector("[data-panels-matrix]")).not.toBeNull()
  })
})
