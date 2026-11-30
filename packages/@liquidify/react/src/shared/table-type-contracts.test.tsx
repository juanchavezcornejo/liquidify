import { createRef } from "react"
import { expect, it } from "vitest"
import { Table, type TableColumn, type TableProps } from "../components/table/table"

const consumerTableLabels = {
  selection: "Selection",
  selectAll: "Select all visible rows",
  columns: "Columns",
  actions: "Actions",
  showColumn: (label: string) => `Show ${label}`,
  moveColumn: (label: string, direction: string) => `Move ${label} ${direction}`,
  resizeColumn: (label: string) => `Width of ${label}`,
  columnWidthValueText: (width: string) =>
    ({ narrow: "Narrow", regular: "Regular", medium: "Medium", wide: "Wide", extraWide: "Extra wide" })[
      width as "narrow" | "regular" | "medium" | "wide" | "extraWide"
    ],
  selectRow: (label: string) => `Select ${label}`,
  expandRow: (label: string) => `Expand ${label}`,
  collapseRow: (label: string) => `Collapse ${label}`,
  moveRow: (label: string) => `Move ${label}`,
  dropRow: (label: string, position: string) => `Drop ${position} ${label}`,
  cancelMove: "Cancel move",
  moving: "Choose a destination for the selected rows.",
  dropSucceeded: "Drop completed.",
  dropRejected: "Drop could not be completed.",
}

type Row = { id: string; count: number }
const rows: readonly Row[] = [{ id: "a", count: 1 }]
const columns: readonly TableColumn<Row>[] = [
  { id: "count", header: "Count", label: "Count", renderCell: (row) => row.count },
]
const shared = { items: rows, columns, getRowId: (row: Row) => row.id }

/** Executed by the ordinary TypeScript gate, not merely transpiled by Vitest. */
function contracts(union: TableProps<Row>) {
  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    selectionMode="single"
    value="a"
    onChange={(value) => {
      const precise: string | null = value
      return precise
    }}
  />
  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    selectionMode="multiple"
    defaultValue={["a"]}
    onChange={(value) => {
      const precise: readonly string[] = value
      // @ts-expect-error Selection payloads remain readonly.
      value.push("b")
      return precise
    }}
  />
  ;<Table<Row>
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    selectionMode="single"
    onChange={(value) => {
      const precise: string | null = value
      return precise
    }}
  />
  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    ref={createRef<HTMLTableElement>()}
    onHover={(hovered, row) => {
      const precise: Row = row
      return hovered && precise.id
    }}
  />
  ;<Table {...union} />
  ;<Table caption="Native">
    <tbody>
      <tr>
        <td>Value</td>
      </tr>
    </tbody>
  </Table>
  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    sortOrder={[]}
    defaultExpandedRows={[]}
    columnCustomization={{ order: [], hidden: [], widths: {} }}
  />
  // @ts-expect-error Row identity is required.
  ;<Table labels={consumerTableLabels} getRowLabel={(item: Row) => item.id} items={rows} columns={columns} />
  // @ts-expect-error Semantic children and typed data are exclusive.
  ;<Table labels={consumerTableLabels} getRowLabel={(item: Row) => item.id} {...shared}>
    <tbody />
  </Table>

  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    // @ts-expect-error Single selection has a scalar payload.
    selectionMode="single"
    value={["a"]}
  />

  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    // @ts-expect-error Multiple selection has an array payload.
    selectionMode="multiple"
    value="a"
  />

  const bothSelection = {
    ...shared,
    labels: consumerTableLabels,
    getRowLabel: (row: Row) => row.id,
    selectionMode: "single" as const,
    value: "a",
    defaultValue: "a",
  }
  // @ts-expect-error The selection value and seed remain exclusive.
  ;<Table {...bothSelection} />

  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    sortOrder={[]}
    // @ts-expect-error Sort value and seed remain exclusive.
    defaultSortOrder={[]}
  />

  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    expandedRows={[]}
    // @ts-expect-error Expansion value and seed remain exclusive.
    defaultExpandedRows={[]}
  />
  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    columnCustomization={{ order: [], hidden: [], widths: {} }}
    // @ts-expect-error Customization value and seed remain exclusive.
    defaultColumnCustomization={{ order: [], hidden: [], widths: {} }}
  />
  // @ts-expect-error Display mode has no selection state.
  ;<Table labels={consumerTableLabels} getRowLabel={(item: Row) => item.id} {...shared} value="a" />

  ;<Table
    labels={consumerTableLabels}
    getRowLabel={(item: Row) => item.id}
    {...shared}
    // @ts-expect-error The ref targets a table.
    ref={createRef<HTMLButtonElement>()}
  />
  // @ts-expect-error Inline styling is not part of the public contract.
  ;<Table labels={consumerTableLabels} getRowLabel={(item: Row) => item.id} {...shared} style={{ color: "red" }} />
}

it("retains Table's precise spread and exclusive-state contracts", () => {
  expect(contracts).toBeTypeOf("function")
})
