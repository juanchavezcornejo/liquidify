import { Backdrop, Material } from "@liquidify/glass"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { LabBackgroundKind } from "../backgrounds"
import { FidelityBoard } from "./FidelityBoard"

/**
 * Fidelity board (LQ-514) — background-keyed side-by-side. For the toolbar-
 * selected Lab background it pins the real iOS capture (light + dark) from
 * `__screenshots__/` (served at `/screenshots/`) beside the live engine panel stack
 * for the same background, so you grade ref-vs-engine 1:1 by eye.
 */
const renderBoard = (background: LabBackgroundKind = "checker", platform: "ios" | "ipados" | "macos" = "ios") =>
  render(
    <Material>
      <Backdrop type="high">
        <FidelityBoard background={background} platform={platform} />
      </Backdrop>
    </Material>,
  )

describe("FidelityBoard", () => {
  it("stamps the selected background on the board root", () => {
    const { container } = renderBoard("diagonal")
    expect(container.querySelector("[data-fidelity-board]")?.getAttribute("data-fidelity-board")).toBe("diagonal")
  })

  it("pins the light + dark Apple captures for the background", () => {
    const { container } = renderBoard("checker")
    const srcs = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"))
    expect(srcs).toContain("/screenshots/light_checker.png")
    expect(srcs).toContain("/screenshots/dark_checker.png")
  })

  it("maps the capture filename by scheme prefix for any background", () => {
    const { container } = renderBoard("gradient")
    const srcs = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"))
    expect(srcs).toContain("/screenshots/light_gradient.png")
    expect(srcs).toContain("/screenshots/dark_gradient.png")
  })

  it("renders one engine panel stack per scheme beside each capture", () => {
    const { container } = renderBoard("checker")
    const stacks = [...container.querySelectorAll("[data-panels-matrix]")]
    expect(stacks.length).toBe(2)
    expect(stacks.map((el) => el.getAttribute("data-scheme")).sort()).toEqual(["dark", "light"])
    // each engine stack carries the selected background
    expect(stacks.every((el) => el.getAttribute("data-bg") === "checker")).toBe(true)
  })
})
