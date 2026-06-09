import { GlassRoot } from "@liquidify/glass"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { PanelsMatrix, parsePanelsParams } from "../PanelsMatrix"

/**
 * Panels-only fidelity page (panels-fidelity push). The matrix renders one glass
 * pane per material over the toolbar-selected Lab background; query params drive
 * the L4 WebGL refraction toggle, the platform whose tokens seed the shader, and
 * a scripted light pose (the deterministic stand-in for pointer / tilt motion).
 */
describe("parsePanelsParams", () => {
  it("defaults to macOS, L4 off, diagonal backdrop, light scheme, no scripted light, static motion", () => {
    expect(parsePanelsParams("")).toEqual({
      platform: "macos",
      l4: false,
      bg: "diagonal",
      scheme: "light",
      light: undefined,
      motion: "static",
      tilt: false,
    })
  })

  it("reads the colour scheme, falling back to light", () => {
    expect(parsePanelsParams("?scheme=dark").scheme).toBe("dark")
    expect(parsePanelsParams("?scheme=light").scheme).toBe("light")
    expect(parsePanelsParams("?scheme=nope").scheme).toBe("light")
  })

  it("reads live motion and the tilt source flag", () => {
    expect(parsePanelsParams("?motion=live").motion).toBe("live")
    expect(parsePanelsParams("?motion=nope").motion).toBe("static")
    expect(parsePanelsParams("?tilt=1").tilt).toBe(true)
    expect(parsePanelsParams("?tilt=0").tilt).toBe(false)
  })

  it("reads a valid backdrop and falls back to diagonal for unknown", () => {
    expect(parsePanelsParams("?bg=checker").bg).toBe("checker")
    expect(parsePanelsParams("?bg=nope").bg).toBe("diagonal")
  })

  it("reads a valid platform", () => {
    expect(parsePanelsParams("?platform=ios").platform).toBe("ios")
    expect(parsePanelsParams("?platform=ipados").platform).toBe("ipados")
  })

  it("falls back to macOS for an unknown platform", () => {
    expect(parsePanelsParams("?platform=windows").platform).toBe("macos")
  })

  it("enables L4 only on l4=1", () => {
    expect(parsePanelsParams("?l4=1").l4).toBe(true)
    expect(parsePanelsParams("?l4=0").l4).toBe(false)
  })

  it("reads a scripted light pose when both axes are present", () => {
    expect(parsePanelsParams("?lightx=0.5&lighty=-0.25").light).toEqual([0.5, -0.25])
  })

  it("ignores a partial or non-numeric light pose", () => {
    expect(parsePanelsParams("?lightx=0.5").light).toBeUndefined()
    expect(parsePanelsParams("?lightx=foo&lighty=bar").light).toBeUndefined()
  })
})

describe("PanelsMatrix", () => {
  const renderMatrix = (params?: Parameters<typeof PanelsMatrix>[0]) =>
    render(
      <GlassRoot perf="high">
        <PanelsMatrix {...params} />
      </GlassRoot>,
    )

  const baseParams = {
    platform: "macos",
    l4: false,
    bg: "diagonal",
    scheme: "light",
    motion: "static",
    tilt: false,
  } as const

  it("renders the 6 Apple panel variants (3 bases × ± tint)", () => {
    const { container } = renderMatrix({ params: { ...baseParams } })
    const keys = [...container.querySelectorAll("[data-panel]")].map((el) => el.getAttribute("data-panel"))
    expect(keys).toEqual(["regular", "regular-tinted", "interactive", "interactive-tinted", "clear", "clear-tinted"])
  })

  it("marks exactly the tinted variants with data-tinted", () => {
    const { container } = renderMatrix({ params: { ...baseParams } })
    const tinted = [...container.querySelectorAll("[data-panel][data-tinted='true']")].map((el) =>
      el.getAttribute("data-panel"),
    )
    expect(tinted).toEqual(["regular-tinted", "interactive-tinted", "clear-tinted"])
  })

  it("reflects the scheme on the iPhone frame", () => {
    const { container } = renderMatrix({ params: { ...baseParams, scheme: "dark" } })
    expect(container.querySelector("[data-panels-matrix]")?.getAttribute("data-scheme")).toBe("dark")
  })

  it("mounts no L4 canvas when L4 is off", () => {
    const { container } = renderMatrix({ params: { ...baseParams, l4: false } })
    expect(container.querySelector("[data-l4-canvas]")).toBeNull()
    expect(container.querySelector("[data-panels-matrix]")?.getAttribute("data-l4")).toBe("off")
  })

  it("mounts an L4 canvas per panel when L4 is on", () => {
    const { container } = renderMatrix({ params: { ...baseParams, platform: "ios", l4: true } })
    expect(container.querySelectorAll("[data-l4-canvas]").length).toBe(6)
    expect(container.querySelector("[data-panels-matrix]")?.getAttribute("data-l4")).toBe("on")
  })

  it("withholds the L4 canvas on the photo backdrop until the texture decodes", () => {
    // The photo source refracts the real decoded JPEG; the canvas is held back
    // until decode so a capture never stamps data-l4-ready over the stand-in.
    // Image.decode is unavailable under jsdom, so the canvas stays unmounted.
    const { container } = renderMatrix({ params: { ...baseParams, platform: "ios", l4: true, bg: "photo" } })
    expect(container.querySelector("[data-l4-canvas]")).toBeNull()
    expect(container.querySelector("[data-panels-matrix]")?.getAttribute("data-l4")).toBe("on")
  })

  it("reads params from the URL when none are passed", () => {
    const { container } = renderMatrix()
    expect(container.querySelector("[data-panels-matrix]")).not.toBeNull()
  })
})
