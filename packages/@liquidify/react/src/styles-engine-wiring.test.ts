/**
 * A3 — the component stylesheet must pull in the glass engine stylesheet so the
 * `--lq-glass-*` custom properties it consumes are actually defined in the
 * shipped package (the engine CSS was orphaned — only the Storybook playground
 * imported a private copy, so the published package shipped undefined vars and
 * the engine fell back to hardcoded literals).
 *
 * jsdom does not resolve `@import`, so (like glass-css.test.ts) we assert the
 * wiring against the stylesheet SOURCE.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8")

describe("styles.css engine wiring (A3)", () => {
  it("imports the glass engine stylesheet so its rules ship", () => {
    expect(css).toMatch(/@import\s+["']@liquidify\/glass\/glass\.css["'];/)
  })

  it("imports the generated material tokens so --lq-glass-material-* are defined", () => {
    expect(css).toMatch(/@import\s+["']@liquidify\/glass\/material-tokens\.css["'];/)
  })
})
