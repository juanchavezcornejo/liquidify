import { afterEach, describe, expect, it, vi } from "vitest"
import { isRtl, resolveDirection } from "./direction"
import { resolveLogicalSide } from "./positioning"

/**
 * Focused coverage for the direction-resolution helpers. The RTL and
 * document-absent (SSR-equivalent) paths are not exercised by the LTR jsdom
 * component suites, so they are pinned here directly.
 */
describe("resolveDirection", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute("dir")
  })

  it("reads rtl from the nearest [dir] ancestor", () => {
    const parent = document.createElement("div")
    parent.setAttribute("dir", "RTL") // case-insensitive
    const child = document.createElement("span")
    parent.appendChild(child)
    expect(resolveDirection(child)).toBe("rtl")
    expect(isRtl(child)).toBe(true)
  })

  it("falls back to <html dir> when no ancestor carries [dir]", () => {
    document.documentElement.setAttribute("dir", "rtl")
    const orphan = document.createElement("div")
    expect(resolveDirection(orphan)).toBe("rtl")
  })

  it("resolves ltr when no document is available (SSR-equivalent)", () => {
    // The `typeof document !== "undefined"` guard's false arm returns null,
    // which normalises to "ltr" (direction.ts:28).
    vi.stubGlobal("document", undefined)
    expect(resolveDirection(null)).toBe("ltr")
  })
})

describe("resolveLogicalSide", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("dir")
  })

  it("passes physical sides through untouched", () => {
    expect(resolveLogicalSide("top", null)).toBe("top")
    expect(resolveLogicalSide("bottom", null)).toBe("bottom")
  })

  it("maps logical sides to physical under LTR", () => {
    expect(resolveLogicalSide("start", null)).toBe("left")
    expect(resolveLogicalSide("end", null)).toBe("right")
  })

  it("mirrors logical sides under RTL (positioning.ts:75-76)", () => {
    const rtl = document.createElement("div")
    rtl.setAttribute("dir", "rtl")
    expect(resolveLogicalSide("start", rtl)).toBe("right")
    expect(resolveLogicalSide("end", rtl)).toBe("left")
  })
})
