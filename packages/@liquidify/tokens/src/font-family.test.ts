import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const BUILD_ROOT = resolve(__dirname, "../build/web")

/**
 * LQ-530 — the library ships a default sans font stack as a token
 * (`--lq-font-family-sans`), Inter → Roboto → system fallback. Tokens-only
 * per ADR-0003; the family is platform-neutral (web stack), so every variant
 * emits the same value.
 */
describe("Style Dictionary build — default font family (LQ-530)", () => {
  for (const platform of ["macos", "ios", "ipados"] as const) {
    it(`${platform} variables.css emits the --lq-font-family-sans stack`, () => {
      const cssPath = resolve(BUILD_ROOT, `${platform}/variables.css`)
      // A missing artifact is a broken build, not a skippable state.
      expect(existsSync(cssPath), `tokens build output missing: ${cssPath}`).toBe(true)
      const css = readFileSync(cssPath, "utf8")
      expect(css).toContain("--lq-font-family-sans")
      expect(css).toContain("Inter")
      expect(css).toContain("Roboto")
      expect(css).toContain("system-ui")
    })
  }
})
