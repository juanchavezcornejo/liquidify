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

type Project = { id: string; name: string }
const initial: readonly Project[] = [{ id: "guide", name: "Field guide" }, { id: "atlas", name: "Atlas" }, { id: "notes", name: "Research notes" }]
const columns: readonly TableColumn<Project>[] = [{ id: "name", header: "Project", label: "Project", renderCell: (project) => project.name }]
export default function Example() {
  const [items, setItems] = useState(initial)
  const [pending, setPending] = useState(false)
  return <div data-doc-example className="table-example"><p>Choose Move Field guide, then remove its row to cancel that move. Restore the rows to try a valid destination.</p><div className="table-example-controls">
    <button type="button" disabled={pending || !items.some((project) => project.id === "guide")} onClick={() => setItems((current) => current.filter((project) => project.id !== "guide"))}>Remove Field guide</button>
    <button type="button" disabled={pending} onClick={() => setItems(initial)}>Restore rows</button>
  </div><Table labels={consumerTableLabels} caption="Reorder projects" items={items} columns={columns} getRowId={(project) => project.id} getRowLabel={(project) => project.name} selectionMode="multiple" dragDrop={{
    getDragItems: (projects) => [{ type: "application/x-project-ids", data: JSON.stringify(projects.map((project) => project.id)) }],
    acceptedTypes: ["application/x-project-ids"],
    canDrop: (_target, position) => position !== "on",
    onDrop: async (request) => {
      const sourceIds = new Set(request.sourceIds)
      const target = request.target
      if (request.operation !== "move" || !sourceIds.size || !target || sourceIds.has(target.id) || !items.some((project) => project.id === target.id) || !request.sourceIds.every((id) => items.some((project) => project.id === id))) return false
      setPending(true)
      try {
        // Stand in for application validation; no persistence or network request is implied.
        await new Promise<void>((resolve) => setTimeout(resolve, 200))
        const moving = items.filter((project) => sourceIds.has(project.id))
        const remaining = items.filter((project) => !sourceIds.has(project.id))
        const index = remaining.findIndex((project) => project.id === target.id) + (request.position === "after" ? 1 : 0)
        setItems([...remaining.slice(0, index), ...moving, ...remaining.slice(index)])
        return true
      } finally { setPending(false) }
    },
  }} /></div>
}
