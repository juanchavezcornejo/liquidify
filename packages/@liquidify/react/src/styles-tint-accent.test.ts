/**
 * T2 — tint="accent" resolves the shared --lq-tint-current to the
 * app-configurable --lq-color-accent token, so an app can rebrand every
 * accent-tinted control at once (overriding --lq-color-accent via
 * LiquidTokenProvider or any cascade scope). jsdom applies no stylesheet, so
 * assert the source rule.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8")

describe("tint=accent (T2)", () => {
  it("maps [data-tint='accent'] to the changeable --lq-color-accent token", () => {
    const rule = css.match(/\[data-tint="accent"\]\s*\{[^}]*\}/)?.[0] ?? ""
    expect(rule, "[data-tint='accent'] rule not found").not.toBe("")
    expect(rule).toContain("--lq-tint-current: var(--lq-color-accent)")
  })
})
