import { afterEach, describe, expect, it, vi } from "vitest"
import { normalizeRowBounds } from "./row-bounds"

afterEach(() => vi.restoreAllMocks())

describe("normalizeRowBounds", () => {
  it("leaves omitted and non-finite bounds unset", () => {
    expect(normalizeRowBounds(undefined, undefined, "TextField")).toEqual({ min: undefined, max: undefined })
    expect(normalizeRowBounds(Number.NaN, Number.POSITIVE_INFINITY, "TextEditor")).toEqual({
      min: undefined,
      max: undefined,
    })
  })

  it("normalizes each bound independently", () => {
    expect(normalizeRowBounds(2.7, undefined, "TextField")).toEqual({ min: 2, max: undefined })
    expect(normalizeRowBounds(undefined, 8.9, "TextField")).toEqual({ min: undefined, max: 8 })
    expect(normalizeRowBounds(-4, 0, "TextEditor")).toEqual({ min: 1, max: 1 })
  })

  it("warns and raises an inverted maximum", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    expect(normalizeRowBounds(8, 3, "TextField")).toEqual({ min: 8, max: 8 })
    expect(warn).toHaveBeenCalledWith(
      "TextField: minLines (8) is greater than maxLines (3); using maxLines = minLines.",
    )
  })

  it("does not warn in production", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = "production"
    try {
      expect(normalizeRowBounds(8, 3, "TextEditor")).toEqual({ min: 8, max: 8 })
      expect(warn).not.toHaveBeenCalled()
    } finally {
      process.env.NODE_ENV = previous
    }
  })
})
