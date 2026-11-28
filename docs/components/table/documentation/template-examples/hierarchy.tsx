import { useState } from "react"
import { Table, type TableColumn } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"
type Project = { id: string; name: string; children?: readonly Project[] }
const projects: readonly Project[] = [{ id: "guide", name: "Field guide", children: [{ id: "chapter", name: "Introduction" }] }, { id: "atlas", name: "Atlas" }]
export default function Example() {
  const [expanded, setExpanded] = useState<readonly string[]>(["guide"])
  const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({})
  const columns: readonly TableColumn<Project>[] = [
    { id: "name", header: "Project", label: "Project", renderCell: (project) => project.name },
    { id: "note", header: "Note", label: "Note", renderCell: (project) => <input aria-label={`Note for ${project.name}`} value={drafts[project.id] ?? ""} onChange={(event) => setDrafts((current) => ({ ...current, [project.id]: event.target.value }))} /> },
  ]
  return <div data-doc-example className="table-example"><p>Write a note for Introduction, collapse Field guide, then expand it again.</p><Table caption="Project notes" items={projects} columns={columns} getRowId={(project) => project.id} getRowLabel={(project) => project.name} getChildren={(project) => project.children} expandedRows={expanded} onExpandedRowsChange={setExpanded} /></div>
}
