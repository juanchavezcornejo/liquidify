import { useId, useState } from "react"
import { BarLayout } from "@liquidify/react/bar-layout"
import { Button } from "@liquidify/react/button"
import { TextField } from "@liquidify/react/text-field"
import "@liquidify/react/styles.css"
import "./layout.css"

const proofs = ["Harbor", "Breakwater", "Lighthouse", "Headland"]

export default function FilterProofs() {
  const fieldId = useId()
  const [draft, setDraft] = useState("")
  const [query, setQuery] = useState("")
  const matches = proofs.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <form data-doc-example className="proof-review" onSubmit={event => {
      event.preventDefault()
      setQuery(draft)
    }}>
      <label htmlFor={fieldId}>Filter proofs by name</label>
      <BarLayout
        shouldGrow
        center={<TextField id={fieldId} value={draft} onChange={setDraft} />}
        end={<Button type="submit" aria-label="Apply filter">Apply</Button>}
        sidebar={
          <div className="proof-results">
            <p role="status">{matches.length} {matches.length === 1 ? "proof" : "proofs"} found</p>
            {matches.length > 0 && <ul>{matches.map(name => <li key={name}>{name}</li>)}</ul>}
          </div>
        }
      />
    </form>
  )
}
