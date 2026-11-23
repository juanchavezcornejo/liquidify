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
import { describe, expect, expectTypeOf, it } from "vitest"
import type { BannerStatus, FormBodyProps, FormHeaderProps } from "./index"
import * as api from "./index"

describe("@liquidify/react barrel", () => {
  it("re-exports the public value bindings", () => {
    expect(typeof api.Button).toBe("function")
    expect(typeof api.ContextMenu).toBe("function")
    expect(typeof api.DatePicker).toBe("function")
    expect(typeof api.DisclosureGroup).toBe("function")
    expect(typeof api.Divider).toBe("function")
    expect(api.EmptyState).toBeDefined()
    expect(typeof api.Form).toBe("function")
    expect(typeof api.Gauge).toBe("function")
    expect(typeof api.GroupBox).toBe("function")
    expect(typeof api.Icon).toBe("function")
    expect(typeof api.Label).toBe("function")
    expect(typeof api.LabeledContent).toBe("function")
    expect(typeof api.Link).toBe("function")
    expect(typeof api.List).toBe("function")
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
    expect(typeof api.Theme).toBe("function")
    expect(typeof api.Toggle).toBe("function")
    expect(typeof api.useThemeContext).toBe("function")
    expect(Array.isArray(api.LIQUID_COLORS)).toBe(true)
    expect(Array.isArray(api.LIQUID_TINTS)).toBe(true)
    expect(Array.isArray(api.SIZE_SCALE)).toBe(true)
    expect(Array.isArray(api.THEME_SCHEMES)).toBe(true)
  })

  it("exports FormBodyProps / FormHeaderProps from the package root (audit §7 P2)", () => {
    // Type-level: fails to compile (and to typecheck via `pnpm -w typecheck`)
    // if either type is not re-exported from the barrel — Form.Body / Form.Header
    // / Form.Footer are public compound sub-components, so their prop types must
    // be independently importable for JSX prop typing.
    expectTypeOf<FormBodyProps>().toHaveProperty("children")
    expectTypeOf<FormHeaderProps>().toHaveProperty("children")
  })

  it("exports BannerStatus from the package root (LQ-751)", () => {
    // Type-level: fails to compile (and to typecheck via `pnpm -w typecheck`)
    // if BannerStatus is not re-exported from the barrel — consumers narrowing
    // on Banner's status prop need this type independently importable from
    // `@liquidify/react`, not just from the component module.
    expectTypeOf<BannerStatus>().toEqualTypeOf<"info" | "success" | "warning" | "error" | "neutral">()
  })

  it("re-exports ICON_NAMES — the runtime companion to the strict IconName type (audit §7)", () => {
    expect(Array.isArray(api.ICON_NAMES)).toBe(true)
    expect(api.ICON_NAMES.length).toBeGreaterThan(0)
    for (const name of api.ICON_NAMES) {
      expect(typeof name).toBe("string")
    }
  })

  it("exposes exactly the documented value exports", () => {
    expect(Object.keys(api).sort()).toEqual([
      "ActionSheet",
      "AdaptiveLayoutProvider",
      "Alert",
      "AppBar",
      "Banner",
      "BarLayout",
      "Button",
      "Code",
      "CodeBlock",
      "ColorPicker",
      "ContextMenu",
      "ControlGroup",
      "DEFAULT_TOOLTIP_DELAY_MS",
      "DatePicker",
      "Dialog",
      "DisclosureGroup",
      "Divider",
      "EmptyState",
      "ExpandableBarRegion",
      "Figure",
      "Form",
      "Gauge",
      "GroupBox",
      "Heading",
      "ICON_NAMES",
      "Icon",
      "LIQUID_ACCENT",
      "LIQUID_COLORS",
      "LIQUID_TINTS",
      "Label",
      "LabeledContent",
      "Link",
      "List",
      "Menu",
      "MinimizableBarRegion",
      "NavigationSplitView",
      "NavigationStack",
      "PageControl",
      "Panel",
      "Picker",
      "Popover",
      "ProgressIndicator",
      "SIZE_SCALE",
      "Section",
      "SegmentedControl",
      "ShareLink",
      "Sheet",
      "Sidebar",
      "SidebarFooter",
      "SidebarGroup",
      "SidebarHeader",
      "SidebarItem",
      "SidebarSection",
      "Slider",
      "Stepper",
      "TABLE_COLUMN_WIDTHS",
      "THEME_SCHEMES",
      "Table",
      "Tabs",
      "Text",
      "TextEditor",
      "TextField",
      "Theme",
      "Toggle",
      "Tooltip",
      "useAdaptiveLayoutContext",
      "useAdaptiveLayoutInteraction",
      "useNavigationSplitView",
      "useNavigationSplitViewContext",
      "useThemeContext",
    ])
  })
})
