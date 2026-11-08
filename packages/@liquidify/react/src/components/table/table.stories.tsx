"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { StoryBlock } from "../../story-kit"
import { Table, type TableColumn, type TableSortDescriptor } from "./table"

const meta = { title: "Controls/Table", component: Table } satisfies Meta<typeof Table>
export default meta
type Row = { id: string; name: string; count: number; children?: Row[] }
const rows: Row[] = [
  { id: "a", name: "Ada", count: 42, children: [{ id: "a1", name: "Draft", count: 1 }] },
  { id: "b", name: "Bo", count: 20 },
]
const columns: TableColumn<Row>[] = [
  {
    id: "name",
    label: "Name",
    header: "Name",
    renderCell: (row) => row.name,
    sortable: true,
    width: { ideal: "medium" },
  },
  {
    id: "count",
    label: "Count",
    header: "Count",
    renderCell: (row) => row.count,
    sortable: true,
    alignment: "numeric",
  },
]
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Semantic table cells and contained overflow.">
      <Table<Row> caption="Results" items={rows} columns={columns} getRowId={(row) => row.id} />
    </StoryBlock>
  ),
}
function InteractiveTable() {
  const [sort, setSort] = useState<readonly TableSortDescriptor[]>([])
  const sorted = [...rows].sort((a, b) => {
    for (const descriptor of sort) {
      const comparison = descriptor.columnId === "name" ? a.name.localeCompare(b.name) : a.count - b.count
      if (comparison) return descriptor.direction === "ascending" ? comparison : -comparison
    }
    return 0
  })
  return (
    <Table<Row>
      caption="Projects"
      items={sorted}
      columns={columns}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.name}
      getChildren={(row) => row.children}
      selectionMode="multiple"
      sortOrder={sort}
      onSortOrderChange={setSort}
      customizable
      variant="inset"
      alternatingRowBackgrounds
      compactPresentation="firstColumn"
      renderCompactRow={(row) => `${row.name}: ${row.count}`}
      dragDrop={{
        getDragItems: (items) => [{ type: "text/plain", data: items.map((row) => row.id).join(",") }],
        acceptedTypes: ["text/plain"],
        onDrop: () => true,
      }}
    />
  )
}
export const Interactive: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock
      title="States"
      details="Selection, sorting, disclosure, token width controls and accessible drag/drop requests."
    >
      <InteractiveTable />
    </StoryBlock>
  ),
}
export const Semantics: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Native headers, caption and embedded links.">
      <Table caption="Packages">
        <thead>
          <tr>
            <th scope="col">Package</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">@liquidify/react</th>
            <td>Ready</td>
          </tr>
        </tbody>
      </Table>
    </StoryBlock>
  ),
}

export const DisabledRows: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="States" details="Rows that cannot participate in selection keep native disabled controls.">
      <Table<Row>
        caption="Selection eligibility"
        items={rows}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectionMode="multiple"
        isRowSelectable={(row) => row.id !== "b"}
      />
    </StoryBlock>
  ),
}
