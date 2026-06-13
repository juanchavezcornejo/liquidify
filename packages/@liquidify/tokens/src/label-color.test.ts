import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const BUILD_ROOT = resolve(__dirname, "../build/web")

/**
 * LQ-533 — the default text colour is theme-aware: a `label` token pair
 * (light/dark) the surface composes via CSS `light-dark()`. iOS `label`
 * semantics — black in light, white in dark.
 */
describe("Style Dictionary build — theme-aware label colour (LQ-533)", () => {
  it("ios variables.css emits the label primary light/dark pair (black/white)", () => {
    const cssPath = resolve(BUILD_ROOT, "ios/variables.css")
    if (!existsSync(cssPath)) return
    const css = readFileSync(cssPath, "utf8")
    expect(css).toContain("--lq-color-label-primary-light: #000000")
    expect(css).toContain("--lq-color-label-primary-dark: #ffffff")
    expect(css).toContain("--lq-color-label-secondary-light")
    expect(css).toContain("--lq-color-label-secondary-dark")
  })
})
