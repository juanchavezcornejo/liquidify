import type { TableDropPosition } from "../components/table/table"
export interface TableLabels {
  readonly selection: string
  readonly selectAll: string
  readonly columns: string
  readonly actions: string
  readonly showColumn: (label: string) => string
  readonly moveColumn: (label: string, direction: "earlier" | "later") => string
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

export const defaultLabels: TableLabels = {
  selection: "Selection",
  selectAll: "Select all visible rows",
  columns: "Columns",
  actions: "Actions",
  showColumn: (label) => `Show ${label}`,
  moveColumn: (label, direction) => `Move ${label} ${direction}`,
  resizeColumn: (label) => `Width of ${label}`,
  selectRow: (label) => `Select ${label}`,
  expandRow: (label) => `Expand ${label}`,
  collapseRow: (label) => `Collapse ${label}`,
  moveRow: (label) => `Move ${label}`,
  dropRow: (label, position) => `Drop ${position} ${label}`,
  cancelMove: "Cancel move",
  moving: "Choose a destination for the selected rows.",
  dropSucceeded: "Drop completed.",
  dropRejected: "Drop could not be completed.",
}
