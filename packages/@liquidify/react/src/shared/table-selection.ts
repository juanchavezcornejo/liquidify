import type { TableDataBaseProps, TableRenderRow } from "../components/table/table"

/** Keep range and single selection independent of rendering and consumer text. */
export function tableSelection<T>({
  data,
  mode,
  visibleRows,
  selected,
  anchor,
  setSelection,
}: {
  readonly data: TableDataBaseProps<T> | undefined
  readonly mode: string
  readonly visibleRows: readonly TableRenderRow<T>[]
  readonly selected: Set<string>
  readonly anchor: { current: string | null }
  readonly setSelection: (next: string | null | readonly string[]) => void
}) {
  return (row: TableRenderRow<T>, checked: boolean, range = false): void => {
    if (data?.isRowSelectable?.(row.item) === false || mode === "none") return
    if (mode === "single") {
      setSelection(checked ? row.id : null)
      return
    }
    let targets = [row]
    if (range && anchor.current) {
      const start = visibleRows.findIndex((r) => r.id === anchor.current),
        end = visibleRows.indexOf(row)
      if (start >= 0) targets = visibleRows.slice(Math.min(start, end), Math.max(start, end) + 1)
    }
    const next = new Set(selected)
    for (const target of targets)
      if (data?.isRowSelectable?.(target.item) !== false) {
        if (checked) next.add(target.id)
        else next.delete(target.id)
      }
    setSelection([...next])
    anchor.current = row.id
  }
}
