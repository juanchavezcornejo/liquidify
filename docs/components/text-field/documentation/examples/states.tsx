import { TextField } from "@liquidify/react"

export default function Example() {
  return (
    <div data-doc-example className="example-grid">
      <div className="example-field">
        <label htmlFor="editable-field">Editable</label>
        <TextField id="editable-field" defaultValue="Alex Morgan" />
      </div>
      <div className="example-field">
        <label htmlFor="disabled-field">Disabled</label>
        <TextField id="disabled-field" disabled defaultValue="Alex Morgan" />
      </div>
      <div className="example-field">
        <label htmlFor="readonly-field">Read-only</label>
        <TextField id="readonly-field" readOnly defaultValue="Alex Morgan" />
      </div>
    </div>
  )
}
