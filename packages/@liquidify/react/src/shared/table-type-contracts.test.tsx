import { createRef } from "react"
import { expect, it } from "vitest"
import { Table, type TableColumn, type TableProps } from "../components/table/table"

type Row = { id: string; count: number }
const rows: readonly Row[] = [{ id: "a", count: 1 }]
const columns: readonly TableColumn<Row>[] = [
  { id: "count", header: "Count", label: "Count", renderCell: (row) => row.count },
]
const shared = { items: rows, columns, getRowId: (row: Row) => row.id }

/** Executed by the ordinary TypeScript gate, not merely transpiled by Vitest. */
function contracts(union: TableProps<Row>) {
  ;<Table
    {...shared}
    selectionMode="single"
    value="a"
    onChange={(value) => {
      const precise: string | null = value
      return precise
    }}
  />
  ;<Table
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
    {...shared}
    selectionMode="single"
    onChange={(value) => {
      const precise: string | null = value
      return precise
    }}
  />
  ;<Table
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
    {...shared}
    sortOrder={[]}
    defaultExpandedRows={[]}
    columnCustomization={{ order: [], hidden: [], widths: {} }}
  />
  // @ts-expect-error Row identity is required.
  ;<Table items={rows} columns={columns} />
  // @ts-expect-error Semantic children and typed data are exclusive.
  ;<Table {...shared}>
    <tbody />
  </Table>
  // @ts-expect-error Single selection has a scalar payload.
  ;<Table {...shared} selectionMode="single" value={["a"]} />
  // @ts-expect-error Multiple selection has an array payload.
  ;<Table {...shared} selectionMode="multiple" value="a" />
  // @ts-expect-error The selection value and seed remain exclusive.
  ;<Table {...shared} selectionMode="single" value="a" defaultValue="a" />
  // @ts-expect-error Sort value and seed remain exclusive.
  ;<Table {...shared} sortOrder={[]} defaultSortOrder={[]} />
  // @ts-expect-error Expansion value and seed remain exclusive.
  ;<Table {...shared} expandedRows={[]} defaultExpandedRows={[]} />
  ;<Table
    {...shared}
    columnCustomization={{ order: [], hidden: [], widths: {} }}
    // @ts-expect-error Customization value and seed remain exclusive.
    defaultColumnCustomization={{ order: [], hidden: [], widths: {} }}
  />
  // @ts-expect-error Display mode has no selection state.
  ;<Table {...shared} value="a" />
  // @ts-expect-error The ref targets a table.
  ;<Table {...shared} ref={createRef<HTMLButtonElement>()} />
  // @ts-expect-error Inline styling is not part of the public contract.
  ;<Table {...shared} style={{ color: "red" }} />
}

it("retains Table's precise spread and exclusive-state contracts", () => {
  expect(contracts).toBeTypeOf("function")
})
