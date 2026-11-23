import { useState } from "react"
import { TextField } from "@liquidify/react"

export default function Example() {
  const [value, setValue] = useState("Project notes")
  return (
    <div data-doc-example>
      <label htmlFor="search-notes">Search notes</label>
      <TextField
        id="search-notes"
        type="search"
        clearable
        clearLabel="Clear search"
        value={value}
        onChange={setValue}
      />
      <p role="status">{value ? `Searching for ${value}` : "Search cleared"}</p>
    </div>
  )
}
