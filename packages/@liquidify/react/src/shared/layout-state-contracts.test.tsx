/** Compile-only compatibility boundaries; typechecked by the ordinary React gate. */
import { createRef } from "react"
import { expect, it } from "vitest"
import { ExpandableBarRegion } from "../components/expandable-bar-region/expandable-bar-region"
import { List } from "../components/list/list"
import { MinimizableBarRegion } from "../components/minimizable-bar-region/minimizable-bar-region"
import { NavigationSplitView } from "../components/navigation-split-view/navigation-split-view"
import { NavigationStack } from "../components/navigation-stack/navigation-stack"
import { Sidebar } from "../components/sidebar/sidebar"
import { Table } from "../components/table/table"

const consumerTableLabels = {
  selection: "Selection",
  selectAll: "Select all visible rows",
  columns: "Columns",
  actions: "Actions",
  showColumn: (label: string) => `Show ${label}`,
  moveColumn: (label: string, direction: string) => `Move ${label} ${direction}`,
  resizeColumn: (label: string) => `Width of ${label}`,
  columnWidthValueText: (width: string) =>
    ({ narrow: "Narrow", regular: "Regular", medium: "Medium", wide: "Wide", extraWide: "Extra wide" })[
      width as "narrow" | "regular" | "medium" | "wide" | "extraWide"
    ],
  selectRow: (label: string) => `Select ${label}`,
  expandRow: (label: string) => `Expand ${label}`,
  collapseRow: (label: string) => `Collapse ${label}`,
  moveRow: (label: string) => `Move ${label}`,
  dropRow: (label: string, position: string) => `Drop ${position} ${label}`,
  cancelMove: "Cancel move",
  moving: "Choose a destination for the selected rows.",
  dropSucceeded: "Drop completed.",
  dropRejected: "Drop could not be completed.",
}

function compatibleStatePairs() {
  const optionalSelection: { value?: string | null; defaultValue?: string | null } = {
    value: null,
    defaultValue: "seed",
  }
  ;<Sidebar {...optionalSelection} ref={createRef<HTMLElement>()} />
  ;<Sidebar value={null} defaultValue="seed">
    <Sidebar.Group
      aria-label="Group"
      expanded={false}
      defaultExpanded
      ref={createRef<HTMLDivElement>()}
      label="Group"
    />
  </Sidebar>
  ;<List selectionMode="single" value={null} defaultValue="seed" ref={createRef<HTMLDivElement>()}>
    <List.Section>
      <List.Item value="seed" label="Seed" ref={createRef<HTMLInputElement>()} />
    </List.Section>
  </List>
  ;<ExpandableBarRegion
    actionLabels={{ expand: "Expand actions", close: "Close actions" }}
    open={false}
    defaultOpen
    label="Actions"
    items={[]}
    ref={createRef<HTMLDivElement>()}
  />
  ;<MinimizableBarRegion
    minimized={false}
    defaultMinimized
    items={[]}
    expandLabel="Restore"
    ref={createRef<HTMLDivElement>()}
  />
  // These existing exclusive state APIs retain their separate contract.
  ;<NavigationSplitView
    skipLinkLabel={"Skip to content"}
    backLabel={"Back"}
    compactSidebarLabel={"Navigation"}
    compactSidebarCloseLabel={"Close navigation"}
    sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
    compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
    value="all"
    // @ts-expect-error Split-view visibility remains an exclusive controlled/default pair.
    defaultValue="automatic"
  >
    Detail
  </NavigationSplitView>
  // @ts-expect-error NavigationStack path remains an exclusive controlled/default pair.
  ;<NavigationStack<string>
    backLabel={"Back"}
    value={[]}
    defaultValue={[]}
    getDestinationKey={(value) => value}
    renderDestination={(value) => value}
  >
    Root
  </NavigationStack>

  ;<Table
    labels={consumerTableLabels}
    getRowLabel={() => "row"}
    items={[]}
    columns={[]}
    getRowId={() => "row"}
    expandedRows={[]}
    // @ts-expect-error Table's independent expansion axis remains exclusive.
    defaultExpandedRows={[]}
  />
}

it("preserves accepted layout state pairs without broadening existing XOR contracts", () => {
  expect(compatibleStatePairs).toBeTypeOf("function")
})
