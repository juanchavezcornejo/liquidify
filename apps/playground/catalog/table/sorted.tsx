"use client"

import "@liquidify/react/styles.css"

import { Heading, Table, type TableSortDescriptor, Text } from "@liquidify/react"
import { useId, useState } from "react"

const projects = [
  { name: "Field guide", pages: 42 },
  { name: "Atlas", pages: 120 },
  { name: "Research notes", pages: 18 },
]
export default function SortedProjects() {
  const titleId = useId()
  const [sort, setSort] = useState<readonly TableSortDescriptor[]>([])
  const [selected, setSelected] = useState<readonly string[]>([])
  const direction = sort[0]?.direction
  const rows = direction
    ? [...projects].sort((a, b) => (direction === "ascending" ? a.pages - b.pages : b.pages - a.pages))
    : projects
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Heading as="h2" variant="subsection" id={titleId}>
        Manuscript lengths
      </Heading>
      <Table
        aria-labelledby={titleId}
        items={rows}
        getRowId={(item) => item.name}
        selectionMode="multiple"
        labels={{ selection: "Selection", selectRow: (name) => `Select ${name}`, selectAll: "Select all projects" }}
        getRowLabel={(item) => item.name}
        value={selected}
        onChange={setSelected}
        sortOrder={sort}
        onSortOrderChange={setSort}
        columns={[
          { id: "project", label: "Project", header: "Project", renderCell: (item) => item.name },
          {
            id: "pages",
            label: "Pages",
            header: "Pages",
            sortable: true,
            alignment: "numeric",
            renderCell: (item) => item.pages,
          },
        ]}
      />
      <Text as="p" role="status">
        Selected: {selected.length ? selected.join(", ") : "None"}
      </Text>
    </div>
  )
}
