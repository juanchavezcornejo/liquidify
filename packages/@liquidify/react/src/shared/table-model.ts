import {
  TABLE_COLUMN_WIDTHS,
  type TableColumn,
  type TableColumnCustomization,
  type TableColumnWidth,
  type TableDataBaseProps,
  type TableRenderRow,
  type TableSortDescriptor,
} from "../components/table/table"

/** Preserve hidden descendants while validating stable, acyclic row identities. */
export function tableRows<T>(
  data: TableDataBaseProps<T> | undefined,
  expanded: readonly string[],
): TableRenderRow<T>[] {
  if (!data) return []
  const source = data
  const rows: TableRenderRow<T>[] = [],
    ids = new Set<string>()
  function visit(items: readonly T[], parent: string | null, visible: boolean) {
    for (const item of items) {
      const key = source.getRowId(item)
      if (ids.has(key)) throw new Error(`Table: duplicate or cyclic row ID "${key}".`)
      ids.add(key)
      const nested = source.getChildren?.(item) ?? []
      rows.push({ item, id: key, parent, children: nested, visible })
      visit(nested, key, visible && expanded.includes(key))
    }
  }
  visit(source.items, null, true)
  return rows
}

/** Clamp a requested token width to the column's declared token bounds. */
export function tableColumnWidth<T>(column: TableColumn<T>, widths: Readonly<Record<string, TableColumnWidth>>) {
  if (typeof column.width === "string") return column.width
  if (!column.width) return undefined
  const min = TABLE_COLUMN_WIDTHS.indexOf(column.width.min ?? "narrow")
  const max = TABLE_COLUMN_WIDTHS.indexOf(column.width.max ?? "extraWide")
  if (min > max) throw new Error("Table: minimum column width exceeds maximum.")
  const requested = TABLE_COLUMN_WIDTHS.indexOf(widths[column.id] ?? column.width.ideal)
  return TABLE_COLUMN_WIDTHS[Math.max(min, Math.min(max, requested))]
}

/** Resolve declared column IDs without admitting stale customization entries. */
export function tableColumns<T>(columns: readonly TableColumn<T>[], custom: TableColumnCustomization) {
  if (new Set(columns.map((c) => c.id)).size !== columns.length) throw new Error("Table: column IDs must be unique.")
  const order = [...new Set([...custom.order, ...columns.map((c) => c.id)])].filter((key) =>
      columns.some((c) => c.id === key),
    ),
    ordered = order.map((key) => columns.find((c) => c.id === key) as TableColumn<T>),
    visibleColumns = ordered.filter((c) => !custom.hidden.includes(c.id))
  return { order, ordered, visibleColumns }
}

/** Reorder adjacent columns only when both descriptors allow the move. */
export function tableMoveColumn<T>(
  columns: readonly TableColumn<T>[],
  order: readonly string[],
  column: TableColumn<T>,
  delta: number,
): string[] | undefined {
  const index = order.indexOf(column.id)
  const other = index + delta
  if (other < 0 || other >= order.length || column.disabledCustomization?.includes("reorder")) return
  if (columns.find((candidate) => candidate.id === order[other])?.disabledCustomization?.includes("reorder")) return
  const next = [...order]
  ;[next[index], next[other]] = [next[other] as string, next[index] as string]
  return next
}

/** Cycle one sort descriptor while preserving secondary descriptors on additive requests. */
export function tableSortOrder(
  sort: readonly TableSortDescriptor[],
  columnId: string,
  additive: boolean,
): readonly TableSortDescriptor[] {
  const current = sort.find((s) => s.columnId === columnId),
    direction =
      current?.direction === "ascending" ? "descending" : current?.direction === "descending" ? null : "ascending"
  return [
    ...(additive ? sort.filter((s) => s.columnId !== columnId) : []),
    ...(direction ? [{ columnId: columnId, direction } as TableSortDescriptor] : []),
  ]
}
