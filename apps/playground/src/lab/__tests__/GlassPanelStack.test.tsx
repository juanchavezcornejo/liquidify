import { GlassRoot } from "@liquidify/glass"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GlassPanelStack, type PanelsParams } from "../GlassPanelStack"

/**
 * GlassPanelStack — the chrome-free six-panel glass surface extracted from the
 * Panels page (LQ-514). It renders the active Lab background plus the six Apple
 * panel variants (Regular/Interactive/Clear ± Tint), with NONE of the old iOS
 * screenshot chrome (status-bar clock, header dropdown). Both the Panels page and
 * the Fidelity Board render through it.
 */
const baseParams: PanelsParams = {
  platform: "macos",
  l4: false,
  bg: "diagonal",
  scheme: "light",
  motion: "static",
  tilt: false,
}

const renderStack = (params: Partial<PanelsParams> = {}) =>
  render(
    <GlassRoot perf="high">
      <GlassPanelStack params={{ ...baseParams, ...params }} />
    </GlassRoot>,
  )

describe("GlassPanelStack", () => {
  it("renders the 6 Apple panel variants (3 bases × ± tint)", () => {
    const { container } = renderStack()
    const keys = [...container.querySelectorAll("[data-panel]")].map((el) => el.getAttribute("data-panel"))
    expect(keys).toEqual(["regular", "regular-tinted", "interactive", "interactive-tinted", "clear", "clear-tinted"])
  })

  it("marks exactly the tinted variants with data-tinted", () => {
    const { container } = renderStack()
    const tinted = [...container.querySelectorAll("[data-panel][data-tinted='true']")].map((el) =>
      el.getAttribute("data-panel"),
    )
    expect(tinted).toEqual(["regular-tinted", "interactive-tinted", "clear-tinted"])
  })

  it("stamps the scheme, l4 state and background on the matrix root", () => {
    const { container } = renderStack({ scheme: "dark" })
    const root = container.querySelector("[data-panels-matrix]")
    expect(root?.getAttribute("data-scheme")).toBe("dark")
    expect(root?.getAttribute("data-l4")).toBe("off")
    expect(root?.getAttribute("data-bg")).toBe("diagonal")
  })

  it("renders NO iOS OS chrome (no status-bar clock or header dropdown)", () => {
    const { container } = renderStack()
    expect(container.textContent ?? "").not.toContain("2:04")
    expect(container.textContent ?? "").not.toContain("⌄")
  })

  it("mounts no L4 canvas when L4 is off", () => {
    const { container } = renderStack({ l4: false })
    expect(container.querySelector("[data-l4-canvas]")).toBeNull()
  })

  it("mounts an L4 canvas per panel when L4 is on", () => {
    const { container } = renderStack({ platform: "ios", l4: true })
    expect(container.querySelectorAll("[data-l4-canvas]").length).toBe(6)
  })
})
