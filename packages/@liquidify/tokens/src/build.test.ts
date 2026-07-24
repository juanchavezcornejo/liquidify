import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const BUILD_ROOT = resolve(__dirname, "../build/web")

describe("Style Dictionary build — system colors", () => {
  it("ios variables.css contains system red token", () => {
    const cssPath = resolve(BUILD_ROOT, "ios/variables.css")
    // A missing artifact is a broken build, not a skippable state.
    expect(existsSync(cssPath), `tokens build output missing: ${cssPath}`).toBe(true)
    const css = readFileSync(cssPath, "utf8")
    expect(css).toContain("--lq-color-system-red-default-light")
    expect(css).toContain("--lq-color-system-blue-default-dark")
    expect(css).toContain("--lq-color-system-gray-1-default-light")
  })
})
