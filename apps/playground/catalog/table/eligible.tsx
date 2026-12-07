"use client"

import "@liquidify/react/styles.css"

import { Table, Text } from "@liquidify/react"
import { useState } from "react"

const projects = [
  { name: "Field guide", ready: true },
  { name: "Atlas", ready: false },
]
export default function PublishableRows() {
  const [selected, setSelected] = useState<readonly string[]>([])
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Table
        caption="Projects ready to publish"
        items={projects}
        getRowId={(item) => item.name}
        getRowLabel={(item) => item.name}
        columns={[
          { id: "project", label: "Project", header: "Project", renderCell: (item) => item.name },
          {
            id: "state",
            label: "State",
            header: "State",
            renderCell: (item) => (item.ready ? "Approved" : "Awaiting review"),
          },
        ]}
        labels={{
          selection: "Selection",
          selectAll: "Select all approved projects",
          selectRow: (label) => `Select ${label}`,
        }}
        selectionMode="multiple"
        value={selected}
        onChange={setSelected}
        isRowSelectable={(item) => item.ready}
      />
      <Text as="p" role="status">
        Selected projects: {selected.length}
      </Text>
    </div>
  )
}
