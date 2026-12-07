import { Button } from "../components/button/button"
import {
  TABLE_COLUMN_WIDTHS,
  type TableColumn,
  type TableColumnCustomization,
  type TableColumnWidth,
  type TableLabels,
} from "../components/table/table"
import { DisclosureGroup } from "../components/disclosure-group/disclosure-group"
import { Slider } from "../components/slider/slider"
import { Toggle } from "../components/toggle/toggle"
import { Text } from "../components/text/text"

interface ControlsProps<T> {
  ordered: TableColumn<T>[]
  custom: TableColumnCustomization
  setCustom: (next: TableColumnCustomization) => void
  visibleColumns: TableColumn<T>[]
  labels: TableLabels
  moveColumn: (column: TableColumn<T>, delta: number) => void
  width: (column: TableColumn<T>) => TableColumnWidth | undefined
}
export function TableColumnControls<T>({
  ordered,
  custom,
  setCustom,
  visibleColumns,
  labels,
  moveColumn,
  width,
}: ControlsProps<T>) {
  return (
    <DisclosureGroup className="lq-table-customization" label={labels.columns}>
      {ordered.map((column, index) => (
        <div key={column.id} className="lq-table-column-settings">
          <Toggle
            variant="checkbox"
            checked={!custom.hidden.includes(column.id)}
            disabled={
              column.disabledCustomization?.includes("visibility") ||
              (visibleColumns.length === 1 && visibleColumns[0]?.id === column.id)
            }
            onChange={(checked) =>
              setCustom({
                ...custom,
                hidden: checked
                  ? custom.hidden.filter((key) => key !== column.id)
                  : [...custom.hidden, column.id],
              })
            }
          >
            {labels.showColumn(column.label)}
          </Toggle>
          <Button
            aria-label={labels.moveColumn(column.label, "earlier")}
            variant="plain"
            disabled={
              index === 0 ||
              column.disabledCustomization?.includes("reorder") ||
              ordered[index - 1]?.disabledCustomization?.includes("reorder")
            }
            onClick={() => moveColumn(column, -1)}
          >
            {labels.moveColumn(column.label, "earlier")}
          </Button>
          <Button
            aria-label={labels.moveColumn(column.label, "later")}
            variant="plain"
            disabled={
              index === ordered.length - 1 ||
              column.disabledCustomization?.includes("reorder") ||
              ordered[index + 1]?.disabledCustomization?.includes("reorder")
            }
            onClick={() => moveColumn(column, 1)}
          >
            {labels.moveColumn(column.label, "later")}
          </Button>
          {typeof column.width === "object" && !column.disabledCustomization?.includes("resize") && (
            <div className="lq-table-width-control">
              <Text>{labels.resizeColumn(column.label)}</Text>
              <Slider
                step={1}
                aria-label={labels.resizeColumn(column.label)}
                aria-valuetext={labels.columnWidthValueText(width(column) ?? "regular", column.label)}
                min={TABLE_COLUMN_WIDTHS.indexOf(column.width.min ?? "narrow")}
                max={TABLE_COLUMN_WIDTHS.indexOf(column.width.max ?? "extraWide")}
                value={TABLE_COLUMN_WIDTHS.indexOf(width(column) ?? "regular")}
                onChange={(index) =>
                  setCustom({
                    ...custom,
                    widths: {
                      ...custom.widths,
                      [column.id]: TABLE_COLUMN_WIDTHS[index] ?? "regular",
                    },
                  })
                }
              />
            </div>
          )}
        </div>
      ))}
    </DisclosureGroup>
  )
}
