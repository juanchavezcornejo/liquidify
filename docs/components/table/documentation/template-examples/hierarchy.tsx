import { useState } from "react"
import { Table, type TableColumn } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"

const consumerTableLabels = {
 selection:"Selection", selectAll:"Select all visible rows", columns:"Columns", actions:"Actions",
 showColumn:(label:string)=>`Show ${label}`, moveColumn:(label:string,direction:string)=>`Move ${label} ${direction}`, resizeColumn:(label:string)=>`Width of ${label}`,
 columnWidthValueText:(width:string)=>({narrow:"Narrow",regular:"Regular",medium:"Medium",wide:"Wide",extraWide:"Extra wide"})[width as "narrow"|"regular"|"medium"|"wide"|"extraWide"],
 selectRow:(label:string)=>`Select ${label}`, expandRow:(label:string)=>`Expand ${label}`, collapseRow:(label:string)=>`Collapse ${label}`, moveRow:(label:string)=>`Move ${label}`, dropRow:(label:string,position:string)=>`Drop ${position} ${label}`,
 cancelMove:"Cancel move", moving:"Choose a destination for the selected rows.", dropSucceeded:"Drop completed.",dropRejected:"Drop could not be completed."
}

type Project = { id: string; name: string; children?: readonly Project[] }
const projects: readonly Project[] = [{ id: "guide", name: "Field guide", children: [{ id: "chapter", name: "Introduction" }] }, { id: "atlas", name: "Atlas" }]
export default function Example() {
  const [expanded, setExpanded] = useState<readonly string[]>(["guide"])
  const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({})
  const columns: readonly TableColumn<Project>[] = [
    { id: "name", header: "Project", label: "Project", renderCell: (project) => project.name },
    { id: "note", header: "Note", label: "Note", renderCell: (project) => <input aria-label={`Note for ${project.name}`} value={drafts[project.id] ?? ""} onChange={(event) => setDrafts((current) => ({ ...current, [project.id]: event.target.value }))} /> },
  ]
  return <div data-doc-example className="table-example"><p>Write a note for Introduction, collapse Field guide, then expand it again.</p><Table labels={consumerTableLabels} caption="Project notes" items={projects} columns={columns} getRowId={(project) => project.id} getRowLabel={(project) => project.name} getChildren={(project) => project.children} expandedRows={expanded} onExpandedRowsChange={setExpanded} /></div>
}
