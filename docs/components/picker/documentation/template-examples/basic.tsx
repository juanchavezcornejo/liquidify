import { useId, useState } from "react"
import { Picker } from "@liquidify/react/picker"
import "./layout.css"
const items = [
  { value: "personal", label: "Personal" },
  { value: "team", label: "Team" },
  { value: "shared", label: "Shared" },
]
export default function BasicPicker() {
  const heading = useId()
  const [workspace, setWorkspace] = useState("personal")
  return <div data-doc-example="picker" data-preview="overlay">
    <h3 id={heading}>Workspace</h3>
    <Picker aria-labelledby={heading} items={items} value={workspace} onChange={setWorkspace} />
    <p>Selected workspace: {workspace}</p>
  </div>
}
