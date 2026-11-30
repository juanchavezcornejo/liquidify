import { useState } from "react"
import { Table, type TableColumn, type TableSortDescriptor } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"

const consumerTableLabels = {
 selection:"Selection", selectAll:"Select all visible rows", columns:"Columns", actions:"Actions",
 showColumn:(label:string)=>`Show ${label}`, moveColumn:(label:string,direction:string)=>`Move ${label} ${direction}`, resizeColumn:(label:string)=>`Width of ${label}`,
 columnWidthValueText:(width:string)=>({narrow:"Narrow",regular:"Regular",medium:"Medium",wide:"Wide",extraWide:"Extra wide"})[width as "narrow"|"regular"|"medium"|"wide"|"extraWide"],
 selectRow:(label:string)=>`Select ${label}`, expandRow:(label:string)=>`Expand ${label}`, collapseRow:(label:string)=>`Collapse ${label}`, moveRow:(label:string)=>`Move ${label}`, dropRow:(label:string,position:string)=>`Drop ${position} ${label}`,
 cancelMove:"Cancel move", moving:"Choose a destination for the selected rows.", dropSucceeded:"Drop completed.",dropRejected:"Drop could not be completed."
}

type Project = { id: string; name: string; pages: number }
const projects: readonly Project[] = [{ id: "guide", name: "Field guide", pages: 42 }, { id: "atlas", name: "Atlas", pages: 120 }, { id: "notes", name: "Research notes", pages: 18 }]
const columns: readonly TableColumn<Project>[] = [
  { id: "name", header: "Project", label: "Project", sortable: true, renderCell: (project) => project.name },
  { id: "pages", header: "Pages", label: "Pages", sortable: true, alignment: "numeric", renderCell: (project) => project.pages },
]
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
  const shared = { items, columns, getRowId: (project: Project) => project.id, getRowLabel: (project: Project) => project.name }
  return <div data-doc-example className="table-example">
    <Table labels={consumerTableLabels} {...shared} caption="Choose one project" selectionMode="single" value={selected} onChange={(next) => setSelected(next)} sortOrder={sortOrder} onSortOrderChange={setSortOrder} />
    <p>Selected project: {projects.find((project) => project.id === selected)?.name ?? "None"}</p>
    <Table labels={consumerTableLabels} {...shared} caption="Choose several projects" selectionMode="multiple" defaultValue={["guide"]} onChange={(next) => setCount(next.length)} />
    <p>Selected in the second table: {count}</p>
  </div>
}
