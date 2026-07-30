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
    // Blank out comments in place — same length, so every index below still
    // points at the same character of the real stylesheet — so a prose mention
    // of the property is not a false positive.
    const code = css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length))

    // Every `@supports (field-sizing: content)` block's [start, end) span,
    // found by brace-matching from its opening brace.
    const guarded: [number, number][] = []
    const opener = /@supports\s*\(field-sizing:\s*content\)\s*\{/g
    for (let m = opener.exec(code); m !== null; m = opener.exec(code)) {
      let depth = 1
      let i = m.index + m[0].length
      while (i < code.length && depth > 0) {
        if (code[i] === "{") depth += 1
        else if (code[i] === "}") depth -= 1
        i += 1
      }
      guarded.push([m.index, i])
    }
    expect(guarded.length).toBeGreaterThan(0)

    // EVERY occurrence must sit inside one of those spans — not merely the ones
    // ahead of the first block, or a second component's rules could slip an
    // unguarded declaration in further down the file.
    const unguarded: number[] = []
    const use = /field-sizing:\s*content/g
    for (let m = use.exec(code); m !== null; m = use.exec(code)) {
      if (!guarded.some(([start, end]) => m.index > start && m.index < end)) unguarded.push(m.index)
    }
    expect(unguarded).toEqual([])
  })
})
