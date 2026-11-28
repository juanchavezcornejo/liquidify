"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Table, type TableColumn } from "../components/table/table"

const meta = { title: "Tests/Table regressions", component: Table } satisfies Meta<typeof Table>
export default meta
const columns: readonly TableColumn<{ id: string; name: string; count: number }>[] = [
  { id: "name", header: "Name", label: "Name", renderCell: (row) => row.name },
]
function DynamicMoveTable() {
  const initial = [
    { id: "a", name: "Ada", count: 1 },
    { id: "b", name: "Bo", count: 2 },
    { id: "c", name: "Cy", count: 3 },
  ]
  const [items, setItems] = useState(initial)
  const [drops, setDrops] = useState(0)
  return (
    <>
      <button type="button" onClick={() => setItems((current) => current.filter((row) => row.id !== "b"))}>
        Remove Bo
      </button>
      <button type="button" onClick={() => setItems(initial)}>
        Restore rows
      </button>
      <output aria-label="Drop count">{drops}</output>
      <Table
        caption="Dynamic moves"
        items={items}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectionMode="multiple"
        defaultValue={["a", "b"]}
        dragDrop={{
          getDragItems: (selected) => [{ type: "text/plain", data: selected.map((row) => row.id).join(",") }],
          onDrop: () => {
            setDrops((count) => count + 1)
            return true
          },
        }}
      />
    </>
  )
}
export const DynamicMoves: StoryObj<typeof meta> = { render: () => <DynamicMoveTable /> }
