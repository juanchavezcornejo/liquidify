/**
 * A10 (#7) — the indeterminate spinner must not freeze mid-rotation under reduced
 * motion. `animation-play-state: paused` left it stuck at a random angle; the
 * reduced-motion rule now collapses the animation AND resets the transform so it
 * rests at its authored 0° pose (the spoke opacity ramp reads as "working"
 * statically). jsdom applies no media queries, so assert the stylesheet SOURCE.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8")

describe("reduced-motion spinner (A10)", () => {
  it("collapses the spinner animation and resets the transform — never paused mid-rotation", () => {
    const commentIdx = css.indexOf("Reduced motion — the spinner stops")
    expect(commentIdx).toBeGreaterThan(-1)
    // Slice the RULE body (after the comment) so the prose explanation — which
    // names the old `paused` declaration — is not a false positive.
    const ruleIdx = css.indexOf(".lq-progress-spinner {", commentIdx)
    const block = css.slice(ruleIdx, ruleIdx + 120)
    expect(block).toContain("animation: none")
    expect(block).toContain("transform: none")
    expect(block).not.toContain("animation-play-state: paused")
  })
})
