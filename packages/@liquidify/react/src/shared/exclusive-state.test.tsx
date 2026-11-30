import { expectTypeOf, it } from "vitest"
import type { NavigationSplitViewProps } from "../components/navigation-split-view/navigation-split-view"
import type { NavigationStackProps } from "../components/navigation-stack/navigation-stack"
import type { TableProps } from "../components/table/table"
import type { AdaptiveBarOptions, UseNavigationSplitViewOptions } from "./use-navigation-split-view"

it("keeps independently controlled axes and omitted defaults assignable", () => {
  const table = { items: [{ id: "a" }], columns: [], getRowId: (item: { id: string }) => item.id }
  const mixed: TableProps<{ id: string }> = {
    getRowLabel: (row: { id: string }) => row.id,
    labels: { selection: "Selection", selectRow: (name: string) => `Select ${name}` },
    ...table,
    selectionMode: "single" as const,
    value: "a",
    defaultSortOrder: [],
    expandedRows: [],
    defaultColumnCustomization: { order: [], hidden: [], widths: {} },
  }
  expectTypeOf(mixed).toMatchTypeOf<TableProps<{ id: string }>>()
  const stack = {
    backLabel: "Back",
    children: "Root",
    getDestinationKey: (value: string) => value,
    renderDestination: (value: string) => value,
  }
  const uncontrolledStack: NavigationStackProps<string> = { ...stack, defaultValue: [] }
  expectTypeOf(uncontrolledStack).toMatchTypeOf<NavigationStackProps<string>>()
  const mixedSplit: NavigationSplitViewProps = {
    skipLinkLabel: "Skip to content",
    children: "Detail",
    value: "all",
    defaultPreferredCompactColumn: "content",
    compactOpen: false,
    topBar: { defaultState: "hidden" },
  }
  expectTypeOf(mixedSplit).toMatchTypeOf<NavigationSplitViewProps>()
  const hook = { rootRef: { current: null }, scrollRef: { current: null } }
  const mixedHook: UseNavigationSplitViewOptions = {
    ...hook,
    defaultValue: "all",
    preferredCompactColumn: "detail",
    defaultCompactOpen: true,
  }
  expectTypeOf(mixedHook).toMatchTypeOf<UseNavigationSplitViewOptions>()

  const customization = { order: [], hidden: [], widths: {} }
  const singleSource = { ...table, selectionMode: "single", value: "a", defaultValue: "a" } as const
  // @ts-expect-error The single state axis cannot be controlled and seeded together.
  const single: TableProps<{ id: string }> = singleSource
  const multipleSource = { ...table, selectionMode: "multiple", value: [], defaultValue: [] } as const
  // @ts-expect-error The multiple state axis cannot be controlled and seeded together.
  const multiple: TableProps<{ id: string }> = multipleSource
  const sortingSource = { ...table, sortOrder: [], defaultSortOrder: [] } as const
  // @ts-expect-error The sorting state axis cannot be controlled and seeded together.
  const sorting: TableProps<{ id: string }> = sortingSource
  const expansionSource = { ...table, expandedRows: [], defaultExpandedRows: [] } as const
  // @ts-expect-error The expansion state axis cannot be controlled and seeded together.
  const expansion: TableProps<{ id: string }> = expansionSource
  const customizedSource = {
    ...table,
    columnCustomization: customization,
    defaultColumnCustomization: customization,
  } as const
  // @ts-expect-error The customized state axis cannot be controlled and seeded together.
  const customized: TableProps<{ id: string }> = customizedSource
  const invalidStackSource = { ...stack, value: [], defaultValue: [] } as const
  // @ts-expect-error The invalidStack state axis cannot be controlled and seeded together.
  const invalidStack: NavigationStackProps<string> = invalidStackSource
  const visibilitySource = { children: "Detail", value: "all", defaultValue: "all" } as const
  // @ts-expect-error The visibility state axis cannot be controlled and seeded together.
  const visibility: NavigationSplitViewProps = visibilitySource
  const compactSource = {
    children: "Detail",
    preferredCompactColumn: "detail",
    defaultPreferredCompactColumn: "detail",
  } as const
  // @ts-expect-error The compact state axis cannot be controlled and seeded together.
  const compact: NavigationSplitViewProps = compactSource
  const modalSource = { children: "Detail", compactOpen: true, defaultCompactOpen: true } as const
  // @ts-expect-error The modal state axis cannot be controlled and seeded together.
  const modal: NavigationSplitViewProps = modalSource
  const barSource = { state: "hidden", defaultState: "hidden" } as const
  // @ts-expect-error The bar state axis cannot be controlled and seeded together.
  const bar: AdaptiveBarOptions = barSource
  const nestedBarSource = { children: "Detail", topBar: { state: "hidden", defaultState: "hidden" } } as const
  // @ts-expect-error The nestedBar state axis cannot be controlled and seeded together.
  const nestedBar: NavigationSplitViewProps = nestedBarSource
  const hookVisibilitySource = { ...hook, value: "all", defaultValue: "all" } as const
  // @ts-expect-error The hookVisibility state axis cannot be controlled and seeded together.
  const hookVisibility: UseNavigationSplitViewOptions = hookVisibilitySource
  const hookColumnSource = {
    ...hook,
    preferredCompactColumn: "detail",
    defaultPreferredCompactColumn: "detail",
  } as const
  // @ts-expect-error The hookColumn state axis cannot be controlled and seeded together.
  const hookColumn: UseNavigationSplitViewOptions = hookColumnSource
  const hookModalSource = { ...hook, compactOpen: true, defaultCompactOpen: true } as const
  // @ts-expect-error The hookModal state axis cannot be controlled and seeded together.
  const hookModal: UseNavigationSplitViewOptions = hookModalSource
  void [
    single,
    multiple,
    sorting,
    expansion,
    customized,
    invalidStack,
    visibility,
    compact,
    modal,
    bar,
    nestedBar,
    hookVisibility,
    hookColumn,
    hookModal,
  ]
})
