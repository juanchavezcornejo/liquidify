import type { TableDataBaseProps } from "../components/table/table"
import type { ExclusiveState } from "./exclusive-state"
import type { TableCustomizationText, TableSelectionText } from "./table-consumer-text"

type TableSecondaryKeys =
  | "sortOrder"
  | "defaultSortOrder"
  | "expandedRows"
  | "defaultExpandedRows"
  | "columnCustomization"
  | "defaultColumnCustomization"
/** Keep callbacks outside distributed value/seed pairs so JSX spreads retain contextual typing. */
type TableCallableDataProps<T> = TableCustomizationText &
  Omit<TableDataBaseProps<T>, TableSecondaryKeys> &
  ExclusiveState<Pick<TableDataBaseProps<T>, "sortOrder" | "defaultSortOrder">, "sortOrder", "defaultSortOrder"> &
  ExclusiveState<
    Pick<TableDataBaseProps<T>, "expandedRows" | "defaultExpandedRows">,
    "expandedRows",
    "defaultExpandedRows"
  > &
  ExclusiveState<
    Pick<TableDataBaseProps<T>, "columnCustomization" | "defaultColumnCustomization">,
    "columnCustomization",
    "defaultColumnCustomization"
  >
export type TableCallableSingleProps<T> = TableSelectionText<T, "single"> &
  TableCallableDataProps<T> & {
    readonly selectionMode: "single"
    readonly onChange?: (next: string | null) => void
  } & ExclusiveState<{ readonly value?: string | null; readonly defaultValue?: string | null }, "value", "defaultValue">
export type TableCallableMultipleProps<T> = TableSelectionText<T, "multiple"> &
  TableCallableDataProps<T> & {
    readonly selectionMode: "multiple"
    readonly onChange?: (next: readonly string[]) => void
  } & ExclusiveState<
    { readonly value?: readonly string[]; readonly defaultValue?: readonly string[] },
    "value",
    "defaultValue"
  >
export type TableCallableDisplayProps<T> = TableCallableDataProps<T> & {
  readonly selectionMode?: "none"
  readonly value?: never
  readonly defaultValue?: never
  readonly onChange?: never
}
