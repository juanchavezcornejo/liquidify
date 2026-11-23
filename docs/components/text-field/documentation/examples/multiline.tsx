import { TextField } from "@liquidify/react"

export default function Example() {
  return (
    <div data-doc-example>
      <label htmlFor="project-description">Project description</label>
      <TextField
        id="project-description"
        multiline
        sizing="relative"
        minLines={2} maxLines={4}
        defaultValue="Describe the project and what success looks like."
      />
    </div>
  )
}
