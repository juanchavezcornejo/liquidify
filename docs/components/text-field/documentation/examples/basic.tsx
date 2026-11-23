import { TextField } from "@liquidify/react"

export default function Example() {
  return (
    <div data-doc-example className="example-field">
      <label htmlFor="display-name">Display name</label>
      <TextField
        id="display-name"
        name="displayName"
        defaultValue="Alex Morgan"
      />
      <p>This name appears on your profile.</p>
    </div>
  )
}
