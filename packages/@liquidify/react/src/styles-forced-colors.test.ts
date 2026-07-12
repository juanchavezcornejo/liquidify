/**
 * A17 — Windows High Contrast / forced-colors focus-ring fallback.
 *
 * jsdom applies no media queries, so (like glass.css's material-fallback test)
 * we assert against the shipped stylesheet SOURCE: styles.css must carry a
 * `@media (forced-colors: active)` block that restores a system-painted
 * `Highlight` focus indicator on the rings that otherwise vanish or keep a
 * non-system accent under Windows High Contrast (WCAG 2.4.7).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8")
// Inner rule braces are 2-space indented, so the first line-start `}` is the
// @media close — non-greedy up to it captures the whole block.
const block = css.match(/@media\s*\(forced-colors:\s*active\)\s*\{[\s\S]*?\n\}/)?.[0] ?? ""

describe("forced-colors focus-ring fallback (A17)", () => {
  it("styles.css declares a forced-colors block", () => {
    expect(block).not.toBe("")
  })

  it("box-shadow-only rings get a system Highlight outline", () => {
    for (const sel of [
      ".lq-pop-up-button-trigger:focus-visible",
      ".lq-pop-up-button-option:focus-visible",
      ".lq-pop-up-button-menuitem:focus-visible",
      ".lq-menu-item:focus-visible",
      ".lq-menu-trigger--menu:focus-visible",
      ".lq-menu-trigger--button:focus-visible",
    ]) {
      expect(block).toContain(sel)
    }
    expect(block).toMatch(/outline:\s*[^;]*Highlight/)
  })

  it("outline-based rings remap outline-color to the system Highlight", () => {
    for (const sel of [
      ".lq-button[data-variant]:focus-visible",
      ".lq-toggle:focus-visible",
      // Slider / Stepper draw the ring on their inner rounded surface (the root
      // is a rectangular layout container), so the Highlight remap follows it.
      ".lq-slider:focus-visible .lq-slider-track",
      ".lq-stepper:focus-visible .lq-stepper-capsule",
      ".lq-text-field-shell:focus-within",
      ".lq-picker:focus-visible",
    ]) {
      expect(block).toContain(sel)
    }
    expect(block).toMatch(/outline-color:\s*Highlight/)
  })
})
