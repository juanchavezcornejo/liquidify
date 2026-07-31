import { afterEach, describe, expect, it, vi } from "vitest"
import { sanitizeLineLimit } from "./line-limit"

const FIELD = { min: 2, max: 4 } as const // TextField's multiline default
const EDITOR = { min: 6, max: 12 } as const // TextEditor's document-region default

afterEach(() => {
  vi.restoreAllMocks()
})

describe("sanitizeLineLimit", () => {
  it("returns the caller's fallback when no range is supplied", () => {
    expect(sanitizeLineLimit(undefined, FIELD, "TextField")).toEqual({ min: 2, max: 4 })
    expect(sanitizeLineLimit(undefined, EDITOR, "TextEditor")).toEqual({ min: 6, max: 12 })
  })

  it("passes a well-formed range through untouched", () => {
    expect(sanitizeLineLimit({ min: 3, max: 9 }, EDITOR, "TextEditor")).toEqual({ min: 3, max: 9 })
  })

  it.each([
    ["NaN", Number.NaN],
    ["+Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY],
  ])("falls back per-bound for a %s bound — the fallback is the caller's, not a constant", (_label, bad) => {
    expect(sanitizeLineLimit({ min: bad, max: 9 }, FIELD, "TextField")).toEqual({ min: 2, max: 9 })
    expect(sanitizeLineLimit({ min: bad, max: 9 }, EDITOR, "TextEditor")).toEqual({ min: 6, max: 9 })
    expect(sanitizeLineLimit({ min: 3, max: bad }, FIELD, "TextField")).toEqual({ min: 3, max: 4 })
    expect(sanitizeLineLimit({ min: 3, max: bad }, EDITOR, "TextEditor")).toEqual({ min: 3, max: 12 })
  })

  it("floors non-integer bounds", () => {
    expect(sanitizeLineLimit({ min: 2.7, max: 8.9 }, EDITOR, "TextEditor")).toEqual({ min: 2, max: 8 })
  })

  it("clamps zero and negative bounds up to one row", () => {
    expect(sanitizeLineLimit({ min: 0, max: 5 }, EDITOR, "TextEditor")).toEqual({ min: 1, max: 5 })
    expect(sanitizeLineLimit({ min: -4, max: -1 }, EDITOR, "TextEditor")).toEqual({ min: 1, max: 1 })
  })

  it("dev-warns on an inverted range and clamps max up to min", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(sanitizeLineLimit({ min: 8, max: 3 }, EDITOR, "TextEditor")).toEqual({ min: 8, max: 8 })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain("TextEditor: lineLimit.min (8) is greater than lineLimit.max (3)")
  })

  it("prefixes the inverted-range warning with the calling component's name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    sanitizeLineLimit({ min: 8, max: 3 }, FIELD, "TextField")
    expect(warn.mock.calls[0]?.[0]).toContain("TextField: lineLimit.min")
  })

  it("does not warn for a well-formed or equal-bound range", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    sanitizeLineLimit({ min: 4, max: 4 }, EDITOR, "TextEditor")
    sanitizeLineLimit(undefined, EDITOR, "TextEditor")
    expect(warn).not.toHaveBeenCalled()
  })

  it("is silent in production even for an inverted range", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = "production"
    try {
      expect(sanitizeLineLimit({ min: 8, max: 3 }, EDITOR, "TextEditor")).toEqual({ min: 8, max: 8 })
      expect(warn).not.toHaveBeenCalled()
    } finally {
      process.env.NODE_ENV = previous
    }
  })
})
