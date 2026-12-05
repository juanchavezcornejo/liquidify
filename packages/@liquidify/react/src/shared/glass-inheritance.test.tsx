/// <reference types="@testing-library/jest-dom" />
import { Backdrop, type GlassMaterial, type GlassPerf, GlassPrimitive, Material } from "@liquidify/glass"
import { cleanup, render } from "@testing-library/react"
import type { ReactElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  ActionSheet,
  Alert,
  AppBar,
  Banner,
  Button,
  CodeBlock,
  ContextMenu,
  ControlGroup,
  DatePicker,
  Dialog,
  DisclosureGroup,
  Link,
  Menu,
  NavigationSplitView,
  NavigationStack,
  PageControl,
  Panel,
  Picker,
  Popover,
  SegmentedControl,
  ShareLink,
  Sidebar,
  Slider,
  Stepper,
  Table,
  Tabs,
  TextEditor,
  TextField,
  Toggle,
  Tooltip,
} from "../index"

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const actions = [{ id: "save", label: "Save" }]
const items = [{ value: "one", label: "One" }]
const trigger = <button type="button">Open</button>
type Overrides = { material?: GlassMaterial; perf?: GlassPerf }
type Surface = { name: string; selector: string; element: (props: Overrides) => ReactElement }

// Only these public surfaces accept per-instance settings. Inspect their own
// glass element so an internal Button cannot accidentally satisfy the assertion.
const configurable: Surface[] = [
  { name: "GlassPrimitive", selector: ".surface", element: (p) => <GlassPrimitive className="surface" {...p} /> },
  {
    name: "ActionSheet",
    selector: ".lq-action-sheet",
    element: (p) => <ActionSheet {...p} aria-label="Actions" trigger={trigger} actions={actions} open />,
  },
  { name: "Alert", selector: ".lq-alert", element: (p) => <Alert {...p} title="Alert" actions={actions} open /> },
  { name: "Banner", selector: ".lq-banner", element: (p) => <Banner {...p} title="Saved" dismissLabel="Dismiss" /> },
  {
    name: "ContextMenu",
    selector: ".lq-context-menu-panel",
    element: (p) => (
      <ContextMenu {...p} aria-label="Actions" items={actions} open>
        Source
      </ContextMenu>
    ),
  },
  { name: "Dialog", selector: ".lq-dialog", element: (p) => <Dialog {...p} title="Save" actions={actions} open /> },
  {
    name: "Panel",
    selector: ".lq-panel",
    element: (p) => (
      <Panel {...p} label="Tools">
        Content
      </Panel>
    ),
  },
  {
    name: "Popover",
    selector: ".lq-popover",
    element: (p) => (
      <Popover {...p} aria-label="Tools" trigger={trigger} open>
        Content
      </Popover>
    ),
  },
  { name: "Tooltip", selector: ".lq-tooltip", element: (p) => <Tooltip {...p} trigger={trigger} label="Tools" open /> },
]

const calendar = (
  <DatePicker
    aria-label="Day"
    labels={{ previousMonth: "Previous", nextMonth: "Next", monthAndYear: "Date", month: "Month", year: "Year" }}
    formatters={{
      monthYearLabel: () => "Month year",
      monthName: String,
      weekdayAbbr: String,
      weekdayLong: String,
      dayLabel: (date) => String(date.getDate()),
      yearLabel: String,
      fullDateLabel: (date) => date.toDateString(),
    }}
  />
)

// Control-owned and compound surfaces inherit through the same engine. Include
// segmented indicators, rails and portalled panels alongside their host elements.
const controls: [string, () => ReactElement, string[]][] = [
  [
    "NavigationStack back action",
    () => (
      <NavigationStack defaultValue={["detail"]} getDestinationKey={String} renderDestination={String} backLabel="Back">
        Root
      </NavigationStack>
    ),
    [".lq-button"],
  ],
  [
    "Table sort control",
    () => (
      <Table
        items={["one"]}
        getRowId={String}
        columns={[{ id: "name", label: "Name", header: "Name", sortable: true, renderCell: String }]}
        caption="Records"
      />
    ),
    [".lq-table-sort"],
  ],
  ["Button", () => <Button aria-label="Save">Save</Button>, [".lq-button"]],
  [
    "Link",
    () => (
      <Link variant="glass" aria-label="Help" href="/help">
        Help
      </Link>
    ),
    [".lq-button"],
  ],
  [
    "ShareLink",
    () => (
      <ShareLink aria-label="Share" item="notes" variant="glass">
        Share
      </ShareLink>
    ),
    [".lq-button"],
  ],
  [
    "CodeBlock copy action",
    () => (
      <CodeBlock
        filename="example.txt"
        source="Example"
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Failed" }}
      />
    ),
    [".lq-button"],
  ],
  [
    "ControlGroup",
    () => (
      <ControlGroup label="Tools">
        <Button aria-label="Save">Save</Button>
      </ControlGroup>
    ),
    [".lq-control-group-surface"],
  ],
  ["DatePicker", () => calendar, [".lq-date-picker"]],
  [
    "DisclosureGroup",
    () => (
      <DisclosureGroup label="Details" variant="translucent">
        Content
      </DisclosureGroup>
    ),
    [".lq-disclosure-group"],
  ],
  [
    "Menu",
    () => (
      <Menu
        aria-label="Actions"
        label="Actions"
        style="button"
        items={[{ kind: "item", id: "save", label: "Save" }]}
        open
      />
    ),
    [".lq-glass[aria-haspopup]", '[role="menu"]'],
  ],
  [
    "PageControl",
    () => <PageControl aria-label="Pages" count={2} getPageLabel={String} backgroundDisplay="always" />,
    [".lq-page-control-plate"],
  ],
  ["Picker menu", () => <Picker aria-label="Choice" items={items} variant="menu" open />, ['[role="listbox"]']],
  [
    "Picker segmented",
    () => <Picker aria-label="Choice" items={items} variant="segmented" />,
    [".lq-segmented-control", ".lq-thumb"],
  ],
  [
    "SegmentedControl",
    () => (
      <SegmentedControl aria-label="Choice">
        <SegmentedControl.Item value="one">One</SegmentedControl.Item>
      </SegmentedControl>
    ),
    [".lq-segmented-control", ".lq-thumb"],
  ],
  [
    "Sidebar",
    () => (
      <Sidebar aria-label="Directory">
        <Sidebar.Group aria-label="Items" label="Items" defaultExpanded>
          <Sidebar.Item aria-label="First" value="first">
            First
          </Sidebar.Item>
        </Sidebar.Group>
      </Sidebar>
    ),
    [".lq-sidebar", ".lq-sidebar-group-trigger", ".lq-sidebar-item"],
  ],
  ["Slider", () => <Slider aria-label="Size" />, [".lq-slider-thumb"]],
  ["Stepper", () => <Stepper aria-label="Count" incrementLabel="Increase" decrementLabel="Decrease" />, [".lq-glass"]],
  [
    "Tabs",
    () => (
      <Tabs aria-label="View">
        <Tabs.Item value="one" label="One" icon={<span />}>
          Content
        </Tabs.Item>
      </Tabs>
    ),
    [".lq-tabs-bar", ".lq-tabs-chip"],
  ],
  ["TextEditor", () => <TextEditor aria-label="Notes" />, [".lq-text-editor-shell"]],
  ["TextField", () => <TextField aria-label="Title" />, [".lq-text-field-shell"]],
  ["TextField multiline", () => <TextField multiline aria-label="Title" />, [".lq-text-field-shell"]],
  ["Toggle", () => <Toggle aria-label="Enabled" />, [".lq-toggle", ".lq-toggle-thumb"]],
  [
    "AppBar.MinimizableRegion",
    () => <AppBar.MinimizableRegion expandLabel="Expand" items={[{ id: "one", content: "Content" }]} />,
    [".lq-glass-morph-material"],
  ],
  [
    "AppBar.ExpandableRegion",
    () => <AppBar.ExpandableRegion label="Tools" actionLabels={{ expand: "Open", close: "Close" }} items={[]} />,
    [".lq-glass-morph-material"],
  ],
  [
    "NavigationSplitView",
    () => (
      <NavigationSplitView
        skipLinkLabel="Skip"
        backLabel="Back"
        compactSidebarLabel="Navigation"
        compactSidebarCloseLabel="Close"
        compactNavigation={{ label: "Navigation", expandLabel: "Expand" }}
        sidebar="Items"
        sidebarToggleLabels={{ show: "Show", hide: "Hide" }}
      >
        Content
      </NavigationSplitView>
    ),
    [".lq-glass"],
  ],
]

function expectSurface(selector: string, material: GlassMaterial, perf: GlassPerf) {
  const elements = document.querySelectorAll(selector)
  expect(elements.length, selector).toBeGreaterThan(0)
  for (const element of elements) {
    expect(element).toHaveAttribute("data-glass-material", material)
    expect(element).toHaveAttribute("data-glass-perf", perf)
  }
}

describe("Glass provider inheritance", () => {
  it.each(configurable)("$name resolves each explicit setting independently", ({ element, selector }) => {
    const { rerender } = render(element({}))
    expectSurface(selector, "regular", "low")
    const scoped = (p: Overrides) => (
      <Material default="clear">
        <Backdrop type="high">{element(p)}</Backdrop>
      </Material>
    )
    rerender(scoped({}))
    expectSurface(selector, "clear", "high")
    rerender(scoped({ material: "frosted" }))
    expectSurface(selector, "frosted", "high")
    rerender(scoped({ perf: "low" }))
    expectSurface(selector, "clear", "low")
    rerender(scoped({ material: "frosted", perf: "low" }))
    expectSurface(selector, "frosted", "low")
  })

  it.each(controls)("%s follows the ambient material and rendering budget", (_name, create, selectors) => {
    const element = create()
    const { rerender } = render(element)
    for (const selector of selectors) expectSurface(selector, "regular", "low")
    rerender(
      <Material default="clear">
        <Backdrop type="high">{element}</Backdrop>
      </Material>,
    )
    for (const selector of selectors) expectSurface(selector, "clear", "high")
  })
})
