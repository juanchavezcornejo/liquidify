import { useState } from "react"
import { Table, type TableColumn, type TableColumnCustomization } from "@liquidify/react/table"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const consumerTableLabels = {
 selection:"Selection", selectAll:"Select all visible rows", columns:"Columns", actions:"Actions",
 showColumn:(label:string)=>`Show ${label}`, moveColumn:(label:string,direction:string)=>`Move ${label} ${direction}`, resizeColumn:(label:string)=>`Width of ${label}`,
 columnWidthValueText:(width:string)=>({narrow:"Narrow",regular:"Regular",medium:"Medium",wide:"Wide",extraWide:"Extra wide"})[width as "narrow"|"regular"|"medium"|"wide"|"extraWide"],
 selectRow:(label:string)=>`Select ${label}`, expandRow:(label:string)=>`Expand ${label}`, collapseRow:(label:string)=>`Collapse ${label}`, moveRow:(label:string)=>`Move ${label}`, dropRow:(label:string,position:string)=>`Drop ${position} ${label}`,
 cancelMove:"Cancel move", moving:"Choose a destination for the selected rows.", dropSucceeded:"Drop completed.",dropRejected:"Drop could not be completed."
}

type Project = { id: string; name: string; status: string; owner: string }
const items: readonly Project[] = [{ id: "guide", name: "Field guide", status: "In review", owner: "Ada" }, { id: "atlas", name: "Atlas", status: "Published", owner: "Bo" }]
const columns: readonly TableColumn<Project>[] = [
  { id: "name", header: "Project", label: "Project", width: { min: "regular", ideal: "medium", max: "extraWide" }, renderCell: (project) => <Text color="primary" weight="bold">{project.name}</Text> },
  { id: "status", header: "Status", label: "Status", renderCell: (project) => project.status },
  { id: "owner", header: "Owner", label: "Owner", defaultVisibility: "hidden", renderCell: (project) => project.owner },
]
const initial: TableColumnCustomization = { order: ["name", "status", "owner"], hidden: ["owner"], widths: {} }
export default function Example() {
  const [customization, setCustomization] = useState(initial)
  return <div data-doc-example className="table-example"><div className="table-example-controls"><button type="button" onClick={() => setCustomization(initial)}>Reset columns</button></div><Table labels={consumerTableLabels} getRowLabel={(project) => project.id} caption="Project columns" items={items} columns={columns} getRowId={(project) => project.id} customizable columnCustomization={customization} onColumnCustomizationChange={setCustomization} compactPresentation="firstColumn" renderCompactRow={(project) => <><Text color="primary" weight="bold">{project.name}</Text><span className="table-example-detail">{project.status} · {project.owner}</span></>} /></div>
}
