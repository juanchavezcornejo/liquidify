import type { TableColumnWidth, TableDropPosition } from "../components/table/table"
/** Consumer-owned names, formatters and announcements for enabled Table features. */
export interface TableLabels {
  /** Heading for the selection column in single and multiple selection. */
  readonly selection: string
  /** Names the action for selecting all rows in multiple selection. */
  readonly selectAll: string
  /** Names the column customization controls. */
  readonly columns: string
  /** Heading for the row actions column. */
  readonly actions: string
  /** Names the visibility control for a column. */
  readonly showColumn: (label: string) => string
  /** Names the action to move a column earlier or later. */
  readonly moveColumn: (label: string, direction: "earlier" | "later") => string
  /** Formats the accessible width value for a column. */
  readonly columnWidthValueText: (width: TableColumnWidth, columnLabel: string) => string
  /** Names the column width control. */
  readonly resizeColumn: (label: string) => string
  /** Names the selection control for a row. */
  readonly selectRow: (label: string) => string
  /** Names the action to reveal a row’s children. */
  readonly expandRow: (label: string) => string
  /** Names the action to hide a row’s children. */
  readonly collapseRow: (label: string) => string
  /** Names the action to start moving a row. */
  readonly moveRow: (label: string) => string
  /** Names the action to drop a row at the specified position. */
  readonly dropRow: (label: string, position: TableDropPosition) => string
  /** Names the action to cancel a move. */
  readonly cancelMove: string
  /** Announces that a row move is in progress. */
  readonly moving: string
  /** Announces a successful drop. */
  readonly dropSucceeded: string
  /** Announces a rejected drop. */
  readonly dropRejected: string
}
