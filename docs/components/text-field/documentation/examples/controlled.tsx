import { useState } from "react"
import { TextField } from "@liquidify/react"

export default function Example() {
  const [name, setName] = useState("Alex")
  return (
    <div data-doc-example>
      <label htmlFor="controlled-name">Display name</label>
      <TextField id="controlled-name" value={name} onChange={setName} />
      <p>Preview: {name || "No name entered"}</p>
    </div>
  )
}
