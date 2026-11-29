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
// The composed sheet contains multiple forced-colors sections. Check the
// declaration belonging to each selector, regardless of section order.
const blocks = [...css.matchAll(/@media\s*\(forced-colors:\s*active\)\s*\{([\s\S]*?)\n\}/g)]
const rules = blocks.flatMap((block) => [
  ...(block[1] ?? "").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]+)\}/g),
])
const declarations = (selector: string): string =>
  rules
    .filter((rule) => (rule[1] ?? "").split(",").some((part) => part.trim() === selector))
    .map((rule) => rule[2])
    .join("\n")

describe("forced-colors focus-ring fallback (A17)", () => {
  it("styles.css declares a forced-colors block", () => {
    expect(blocks.length).toBeGreaterThan(0)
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
      expect(declarations(sel)).toMatch(/outline:\s*[^;]*Highlight/)
    }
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
      expect(declarations(sel)).toMatch(/outline-color:\s*Highlight/)
    }
  })
})
