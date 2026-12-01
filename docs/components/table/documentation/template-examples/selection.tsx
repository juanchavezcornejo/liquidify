import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Table, type TableColumn, type TableSortDescriptor } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"

type Project = { id: string; name: string; pages: number }
const projects: readonly Project[] = [
  { id: "guide", name: "Field guide", pages: 42 },
  { id: "atlas", name: "Atlas", pages: 120 },
  { id: "notes", name: "Research notes", pages: 18 },
]
const columns: readonly TableColumn<Project>[] = [
  {
    id: "name",
    header: "Project",
    label: "Project",
    sortable: true,
    renderCell: (project) => project.name,
  },
  {
    id: "pages",
    header: "Pages",
    label: "Pages",
    sortable: true,
    alignment: "numeric",
    renderCell: (project) => project.pages,
  },
]
const displayColumns = columns.map((column) => ({ ...column, sortable: false }))
export default function Example() {
  const [count, setCount] = useState(1)
  const [selected, setSelected] = useState<string | null>("guide")
  const [sortOrder, setSortOrder] = useState<readonly TableSortDescriptor[]>([])
  const items = [...projects].sort((a, b) => {
    for (const sort of sortOrder) {
      const comparison = sort.columnId === "name" ? a.name.localeCompare(b.name) : a.pages - b.pages
      if (comparison) return sort.direction === "ascending" ? comparison : -comparison
    }
    return 0
  })
  const shared = {
    getRowId: (project: Project) => project.id,
    getRowLabel: (project: Project) => project.name,
  }
  const labels = {
    selection: "Selection",
    selectRow: (name: string) => `Select ${name}`,
    selectAll: "Select all visible rows",
  }
  return (
    <div data-doc-example="selection" className="table-example">
      <Table
        {...shared}
        items={items}
        columns={columns}
        labels={labels}
        caption="Choose one project"
        selectionMode="single"
        value={selected}
        onChange={(next) => setSelected(next)}
        sortOrder={sortOrder}
        onSortOrderChange={setSortOrder}
      />
      <Text as="p">
        Selected project: {projects.find((project) => project.id === selected)?.name ?? "None"}
      </Text>
      <Table
        {...shared}
        items={projects}
        columns={displayColumns}
        labels={labels}
        caption="Choose several projects"
        selectionMode="multiple"
        defaultValue={["guide"]}
        onChange={(next) => setCount(next.length)}
      />
      <Text as="p">Selected in the second table: {count}</Text>
    </div>
  )
}
