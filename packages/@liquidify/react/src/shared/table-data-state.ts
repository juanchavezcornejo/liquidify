"use client"
import type { TableColumnCustomization, TableDataBaseProps, TableSortDescriptor } from "../components/table/table"
import { useControllableState } from "./use-controllable-state"

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
/** Independent sort, expansion and customization axes; application data remains caller-owned. */
export function useTableDataState<T>(data: TableDataBaseProps<T> | undefined) {
  const [sort, setSort] = useControllableState<readonly TableSortDescriptor[]>({
    value: data?.sortOrder,
    defaultValue: data?.defaultSortOrder ?? [],
    onChange: data?.onSortOrderChange,
    componentName: "Table",
    propName: "sortOrder",
    shouldNotify: (a, b) => !equal(a, b),
  })
  const [expanded, setExpanded] = useControllableState<readonly string[]>({
    value: data?.expandedRows,
    defaultValue: data?.defaultExpandedRows ?? [],
    onChange: data?.onExpandedRowsChange,
    componentName: "Table",
    propName: "expandedRows",
    shouldNotify: (a, b) => !equal(a, b),
  })
  const [custom, setCustom] = useControllableState<TableColumnCustomization>({
    value: data?.columnCustomization,
    defaultValue: data?.defaultColumnCustomization ?? {
      order: data?.columns.map((c) => c.id) ?? [],
      hidden: data?.columns.filter((c) => c.defaultVisibility === "hidden").map((c) => c.id) ?? [],
      widths: {},
    },
    onChange: data?.onColumnCustomizationChange,
    componentName: "Table",
    propName: "columnCustomization",
    shouldNotify: (a, b) => !equal(a, b),
  })
  return { sort, setSort, expanded, setExpanded, custom, setCustom }
}
