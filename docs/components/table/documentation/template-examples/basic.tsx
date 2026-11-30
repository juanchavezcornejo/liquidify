import { Table, type TableColumn } from "@liquidify/react/table"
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

type Project = { id: string; name: string; status: string }
const projects: readonly Project[] = [
  { id: "guide", name: "Field guide", status: "In review" },
  { id: "atlas", name: "Atlas", status: "Published" },
  { id: "notes", name: "Research notes", status: "Draft" },
]
const columns: readonly TableColumn<Project>[] = [
  { id: "name", header: "Project", label: "Project", renderCell: (project) => <Text color="primary" weight="bold">{project.name}</Text> },
  { id: "status", header: "Status", label: "Status", renderCell: (project) => project.status },
]
export default function Example() {
  return <div data-doc-example className="table-example"><Table labels={consumerTableLabels} getRowLabel={(project) => project.id} caption="Publication projects" items={projects} columns={columns} getRowId={(project) => project.id} alternatingRowBackgrounds /></div>
}
