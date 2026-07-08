/**
 * Barrel smoke test for the public `@liquidify/react` entry point.
 *
 * `index.ts` is the consumer-facing surface: a list of value-level
 * re-exports. Type-only re-exports are erased at runtime, but each
 * `export { … }` of a runtime binding is an executed line — so importing the
 * barrel and asserting every value export resolves keeps those lines covered
 * (ADR-0002 line floor) and guards the public API shape against an accidental
 * drop or rename of a named export.
 */
import { describe, expect, it } from "vitest"
import * as api from "./index"

describe("@liquidify/react barrel", () => {
  it("re-exports the public value bindings", () => {
    // Button is a plain function component; Slot is a forwardRef exotic
    // (an object carrying `$$typeof`/`render`), so assert it merely resolves.
    expect(typeof api.Button).toBe("function")
    expect(typeof api.ContextMenu).toBe("function")
    expect(typeof api.Divider).toBe("function")
    expect(typeof api.Form).toBe("function")
    expect(typeof api.Icon).toBe("function")
    expect(typeof api.Picker).toBe("function")
    expect(typeof api.ProgressIndicator).toBe("function")
    expect(typeof api.Section).toBe("function")
    expect(typeof api.SegmentedControl).toBe("function")
    expect(typeof api.ShareLink).toBe("function")
    expect(typeof api.Sheet).toBe("function")
    expect(typeof api.Slider).toBe("function")
    expect(typeof api.Stepper).toBe("function")
    expect(typeof api.Text).toBe("function")
    expect(typeof api.TextField).toBe("function")
    expect(typeof api.Toggle).toBe("function")
    expect(api.Slot).toBeDefined()
    expect(Array.isArray(api.LIQUID_COLORS)).toBe(true)
    expect(Array.isArray(api.LIQUID_TINTS)).toBe(true)
    expect(Array.isArray(api.SIZE_SCALE)).toBe(true)
  })

  it("exposes exactly the documented value exports", () => {
    expect(Object.keys(api).sort()).toEqual([
      "ActionSheet",
      "Alert",
      "Button",
      "ContextMenu",
      "Divider",
      "Form",
      "Icon",
      "LIQUID_ACCENT",
      "LIQUID_COLORS",
      "LIQUID_TINTS",
      "Picker",
      "ProgressIndicator",
      "SIZE_SCALE",
      "Section",
      "SegmentedControl",
      "ShareLink",
      "Sheet",
      "Slider",
      "Slot",
      "Stepper",
      "Text",
      "TextField",
      "Toggle",
    ])
  })
})
