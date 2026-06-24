/**
 * A4 — `field-sizing: content` (textarea auto-grow) only baselines at Chrome 123
 * / Safari 18.4 and has no down-level polyfill, so it must sit behind a CSS
 * feature query (a `supports` block) with a scroll fallback — otherwise the
 * `content` sizing rule pairs it with `overflow-y: hidden` and clips over-long
 * content out of reach on the declared browser floor.
 *
 * jsdom applies no feature queries, so we assert against the stylesheet SOURCE.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8")

describe("field-sizing browser-floor guard (A4)", () => {
  it("guards field-sizing:content behind @supports", () => {
    expect(css).toMatch(/@supports\s*\(field-sizing:\s*content\)/)
  })

  it("uses no unguarded field-sizing:content (the base rules scroll below the floor)", () => {
    const supportsIdx = css.indexOf("@supports (field-sizing: content)")
    expect(supportsIdx).toBeGreaterThan(-1)
    // Strip comments so a prose mention of the property is not a false positive.
    const base = css.slice(0, supportsIdx).replace(/\/\*[\s\S]*?\*\//g, "")
    expect(base).not.toMatch(/field-sizing:\s*content/)
  })
})
