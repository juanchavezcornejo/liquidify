// LQ-audit P0.B1 · exported_platform_token_identity (§5 P0.B1, §12)
//
// ADR-0014 accepts a single iOS baseline. The default public artifacts
// (`build/web/variables.css`, `build/web/tokens.json`, and the
// `./variables.css` export) must be the iOS build — byte-identical to
// `build/web/ios/variables.css` — not a macOS snapshot.
//
// P0.B3 note: a test that silently `return`s when the build artifact is
// missing lets a partially failed build pass as green. These assertions
// fail loudly (via `existsSync` assertions) instead of skipping.

import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const PKG_ROOT = resolve(__dirname, "..")
const BUILD_ROOT = resolve(PKG_ROOT, "build/web")

describe("exported_platform_token_identity — default artifacts == iOS", () => {
  it("build/web/variables.css exists (build has run)", () => {
    expect(existsSync(resolve(BUILD_ROOT, "variables.css"))).toBe(true)
  })

  it("build/web/ios/variables.css exists (build has run)", () => {
    expect(existsSync(resolve(BUILD_ROOT, "ios/variables.css"))).toBe(true)
  })

  it("default variables.css is byte-identical to the iOS build", () => {
    const defaultCss = readFileSync(resolve(BUILD_ROOT, "variables.css"), "utf8")
    const iosCss = readFileSync(resolve(BUILD_ROOT, "ios/variables.css"), "utf8")
    expect(defaultCss).toBe(iosCss)
  })

  it("default tokens.json is byte-identical to the iOS build", () => {
    const defaultJsonPath = resolve(BUILD_ROOT, "tokens.json")
    const iosJsonPath = resolve(BUILD_ROOT, "ios/tokens.json")
    expect(existsSync(defaultJsonPath)).toBe(true)
    expect(existsSync(iosJsonPath)).toBe(true)
    const defaultJson = readFileSync(defaultJsonPath, "utf8")
    const iosJson = readFileSync(iosJsonPath, "utf8")
    expect(defaultJson).toBe(iosJson)
  })

  it("default variables.css does not carry a macOS-variant banner", () => {
    const defaultCss = readFileSync(resolve(BUILD_ROOT, "variables.css"), "utf8")
    expect(defaultCss).not.toMatch(/Default = macOS variant/i)
  })

  it("package.json `./variables.css` export resolves to the iOS build, not macOS", () => {
    const pkg = JSON.parse(readFileSync(resolve(PKG_ROOT, "package.json"), "utf8"))
    expect(pkg.exports["./variables.css"]).toBe("./build/web/ios/variables.css")
  })

  it("package.json `./tokens.json` export resolves to the iOS build, not the macOS-derived flat copy", () => {
    const pkg = JSON.parse(readFileSync(resolve(PKG_ROOT, "package.json"), "utf8"))
    // Either the flat `build/web/tokens.json` (once it is itself the iOS
    // build) or an explicit `build/web/ios/tokens.json` target is
    // acceptable — what's forbidden is pointing at `build/web/macos/*`.
    expect(pkg.exports["./tokens.json"]).not.toMatch(/\/macos\//)
  })
})
