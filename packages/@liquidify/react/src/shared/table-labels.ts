import type { TableColumnWidth, TableDropPosition } from "../components/table/table"
export interface TableLabels {
  readonly selection: string
  readonly selectAll: string
  readonly columns: string
  readonly actions: string
  readonly showColumn: (label: string) => string
  readonly moveColumn: (label: string, direction: "earlier" | "later") => string
  readonly columnWidthValueText: (width: TableColumnWidth, columnLabel: string) => string
  readonly resizeColumn: (label: string) => string
  readonly selectRow: (label: string) => string
  readonly expandRow: (label: string) => string
  readonly collapseRow: (label: string) => string
  readonly moveRow: (label: string) => string
  readonly dropRow: (label: string, position: TableDropPosition) => string
  readonly cancelMove: string
  readonly moving: string
  readonly dropSucceeded: string
  readonly dropRejected: string
}
