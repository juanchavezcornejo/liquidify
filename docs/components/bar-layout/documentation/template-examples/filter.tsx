import { List } from "@liquidify/react/list"
import { Text } from "@liquidify/react/text"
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
      <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Filter proofs by name</Text></label>
      <BarLayout
        shouldGrow
        center={<TextField id={fieldId} value={draft} onChange={setDraft} />}
        end={<Button type="submit" aria-label="Apply filter">Apply</Button>}
        sidebar={
          <div className="proof-results">
            <Text as="p" role="status">{matches.length} {matches.length === 1 ? "proof" : "proofs"} found</Text>
            {matches.length > 0 && <List><List.Section>{matches.map(name => <List.Item key={name} label={name} />)}</List.Section></List>}
          </div>
        }
      />
    </form>
  )
}
