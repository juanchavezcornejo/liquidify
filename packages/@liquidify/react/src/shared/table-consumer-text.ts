import type { TableDataBaseProps } from "../components/table/table"
import { requireText, requireTextCallback } from "./consumer-text"
import type { TableLabels } from "./table-labels"

/** Validate only configured features; absent fields are never read by disabled features. */
export function tableConsumerText<T>(
  data: TableDataBaseProps<T> | undefined,
  mode: string,
  hasChildren: boolean,
): TableLabels {
  const input = data?.labels
  const required = new Set<keyof TableLabels>()
  const add = (...keys: (keyof TableLabels)[]) => {
    for (const key of keys) required.add(key)
  }
  if (mode !== "none") add("selection", "selectRow")
  if (mode === "multiple") add("selectAll")
  if (data?.getChildren || hasChildren) add("expandRow", "collapseRow")
  if (data?.customizable) add("columns", "showColumn", "moveColumn", "resizeColumn", "columnWidthValueText")
  if (data?.renderRowActions || data?.dragDrop) add("actions")
  if (data?.dragDrop?.getDragItems) add("moveRow", "dropRow", "cancelMove", "moving", "dropRejected")
  if (data?.dragDrop?.onDrop) add("dropSucceeded", "dropRejected")
  if (
    (mode !== "none" || data?.getChildren || data?.dragDrop?.getDragItems) &&
    typeof data?.getRowLabel !== "function"
  ) {
    throw new TypeError("Table.getRowLabel: supply a consumer-owned row name callback.")
  }
  const callbacks = new Set<keyof TableLabels>([
    "showColumn",
    "moveColumn",
    "resizeColumn",
    "columnWidthValueText",
    "selectRow",
    "expandRow",
    "collapseRow",
    "moveRow",
    "dropRow",
  ])
  const output: Record<string, unknown> = { ...input }
  for (const key of required) {
    const value = input?.[key]
    output[key] = callbacks.has(key)
      ? requireTextCallback(value as ((...args: unknown[]) => string) | undefined, `Table.labels.${key}`)
      : requireText(value, `Table.labels.${key}`)
  }
  // The enabled-feature checks above establish the fields consumed by each branch.
  return output as unknown as TableLabels
}

/** Boolean feature flags are checked by types; data-dependent callback features are checked at render. */
export type TableCustomizationText =
  | { readonly customizable?: false }
  | {
      readonly customizable: boolean
      readonly labels: Pick<
        TableLabels,
        "columns" | "showColumn" | "moveColumn" | "resizeColumn" | "columnWidthValueText"
      >
    }

export type TableSelectionText<T, Mode extends "single" | "multiple"> = {
  readonly getRowLabel: (item: T) => string
  readonly labels: Pick<TableLabels, "selection" | "selectRow" | (Mode extends "multiple" ? "selectAll" : never)>
}
