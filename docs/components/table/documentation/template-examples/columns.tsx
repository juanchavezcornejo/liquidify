import { Button } from "@liquidify/react/button"
import { useState } from "react"
import { Table, type TableColumn, type TableColumnCustomization } from "@liquidify/react/table"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

type Project = { id: string; name: string; status: string; owner: string }
const items: readonly Project[] = [
  { id: "guide", name: "Field guide", status: "In review", owner: "Ada" },
  { id: "atlas", name: "Atlas", status: "Published", owner: "Bo" },
]
const columns: readonly TableColumn<Project>[] = [
  {
    id: "name",
    header: "Project",
    label: "Project",
    width: { min: "regular", ideal: "medium", max: "extraWide" },
    renderCell: (project) => (
      <Text color="primary" weight="bold">
        {project.name}
      </Text>
    ),
  },
  { id: "status", header: "Status", label: "Status", renderCell: (project) => project.status },
  {
    id: "owner",
    header: "Owner",
    label: "Owner",
    defaultVisibility: "hidden",
    renderCell: (project) => project.owner,
  },
]
const initial: TableColumnCustomization = {
  order: ["name", "status", "owner"],
  hidden: ["owner"],
  widths: {},
}
export default function Example() {
  const [customization, setCustomization] = useState(initial)
  return (
    <div data-doc-example="columns" className="table-example">
      <div className="table-example-controls">
        <Button aria-label="Reset columns" onClick={() => setCustomization(initial)}>
          Reset columns
        </Button>
      </div>
      <Table
        labels={{
          columns: "Columns",
          showColumn: (name) => `Show ${name}`,
          moveColumn: (name, direction) => `Move ${name} ${direction}`,
          resizeColumn: (name) => `Width of ${name}`,
          columnWidthValueText: (width) =>
            ({
              narrow: "Narrow",
              regular: "Regular",
              medium: "Medium",
              wide: "Wide",
              extraWide: "Extra wide",
            })[width],
        }}
        caption="Project columns"
        items={items}
        columns={columns}
        getRowId={(project) => project.id}
        customizable
        columnCustomization={customization}
        onColumnCustomizationChange={setCustomization}
        compactPresentation="firstColumn"
        renderCompactRow={(project) => (
          <>
            <Text color="primary" weight="bold">
              {project.name}
            </Text>
            <span className="table-example-detail">
              <Text>
                {project.status} · {project.owner}
              </Text>
            </span>
          </>
        )}
      />
    </div>
  )
}
