import { Backdrop, Material } from "@liquidify/glass"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GlassPanelStack, type PanelsParams } from "../GlassPanelStack"

/**
 * GlassPanelStack — the chrome-free six-panel glass surface extracted from the
 * Panels page (LQ-514). It renders the active Lab background plus the six Apple
 * panel variants (Frosted/Regular/Clear ± Tint), with NONE of the old iOS
 * screenshot chrome (status-bar clock, header dropdown). Both the Panels page and
 * the Fidelity Board render through it.
 */
const baseParams: PanelsParams = {
  bg: "diagonal",
  scheme: "light",
  motion: "static",
  tilt: false,
}

const renderStack = (params: Partial<PanelsParams> = {}) =>
  render(
    <Material>
      <Backdrop type="high">
        <GlassPanelStack params={{ ...baseParams, ...params }} />
      </Backdrop>
    </Material>,
  )

describe("GlassPanelStack", () => {
  it("renders the 6 Apple panel variants (3 bases × ± tint)", () => {
    const { container } = renderStack()
    const keys = [...container.querySelectorAll("[data-panel]")].map((el) => el.getAttribute("data-panel"))
    expect(keys).toEqual(["frosted", "frosted-tinted", "regular", "regular-tinted", "clear", "clear-tinted"])
  })

  it("marks exactly the tinted variants with data-tinted", () => {
    const { container } = renderStack()
    const tinted = [...container.querySelectorAll("[data-panel][data-tinted='true']")].map((el) =>
      el.getAttribute("data-panel"),
    )
    expect(tinted).toEqual(["frosted-tinted", "regular-tinted", "clear-tinted"])
  })

  it("stamps the scheme and background on the matrix root", () => {
    const { container } = renderStack({ scheme: "dark" })
    const root = container.querySelector("[data-panels-matrix]")
    expect(root?.getAttribute("data-scheme")).toBe("dark")
    expect(root?.getAttribute("data-bg")).toBe("diagonal")
  })

  it("renders NO iOS OS chrome (no status-bar clock or header dropdown)", () => {
    const { container } = renderStack()
    expect(container.textContent ?? "").not.toContain("2:04")
    expect(container.textContent ?? "").not.toContain("⌄")
  })

  it("mounts no canvas — the engine is CSS/SVG only (ADR-0011)", () => {
    const { container } = renderStack()
    expect(container.querySelector("canvas")).toBeNull()
  })
})
