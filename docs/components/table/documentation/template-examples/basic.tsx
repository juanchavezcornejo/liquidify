import { Table, type TableColumn } from "@liquidify/react/table"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

type Project = { id: string; name: string; status: string }
const projects: readonly Project[] = [
  { id: "guide", name: "Field guide", status: "In review" },
  { id: "atlas", name: "Atlas", status: "Published" },
  { id: "notes", name: "Research notes", status: "Draft" },
]
const columns: readonly TableColumn<Project>[] = [
  {
    id: "name",
    width: "medium",
    header: "Project",
    label: "Project",
    renderCell: (project) => (
      <Text color="primary" weight="bold">
        {project.name}
      </Text>
    ),
  },
  {
    id: "status",
    width: "regular",
    header: "Status",
    label: "Status",
    renderCell: (project) => project.status,
  },
]
export default function Example() {
  return (
    <div data-doc-example="basic" className="table-example">
      <Table
        caption="Publication projects"
        items={projects}
        columns={columns}
        getRowId={(project) => project.id}
      />
    </div>
  )
}
